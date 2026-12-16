'use strict';
// Muster Armies — tabla "Select Battle Size" (11ª). Fuente: Core Rules 25.03 (40k.app, texto de la app) contrastada con el artículo oficial de Warhammer Community.
// Un ejército no puede superar ninguno de los valores. El Unit Limit es el máximo de unidades con el mismo nombre de ficha; se duplica para BATTLELINE.
// Pendiente: Detachment Points por destacamento y límite de mejoras (hacen falta los valores DP de cada destacamento: están en la app/Munitorum).
const BATTLE_SIZES = { INCURSION: { points: 1000, dp: 2, enhancements: 2, unitLimit: 2 }, 'STRIKE FORCE': { points: 2000, dp: 3, enhancements: 4, unitLimit: 3 }, ONSLAUGHT: { points: 3000, dp: 4, enhancements: 4, unitLimit: 3, unofficial: true } };   // Onslaught: 3000 pts confirmado por Warhammer Community; 4 DP / 4 mejoras según New Recruit y CadetCraft (Wahapedia no lo recoge)
// list: [{ name, count, points?, keywords? }] -> { ok, errors }
function validate(list, size, db) {
  const B = BATTLE_SIZES[size]; if (!B) return { ok: false, errors: ['Tamaño de batalla desconocido: ' + size] };
  const errors = [], byName = {}; let pts = 0;
  const D = Array.isArray(db) ? db : Object.values(db || {});
  for (const e of list) {
    const sheet = D.find(u => u.name === e.name) || {}; const kws = (e.keywords || sheet.keywords || []).map(k => String(k).toUpperCase());
    byName[e.name] = byName[e.name] || { n: 0, battleline: kws.includes('BATTLELINE'), transport: kws.includes('DEDICATED TRANSPORT'), epic: kws.includes('EPIC HERO') }; byName[e.name].n++;
    pts += e.points != null ? e.points : require('./roster').unitCost(sheet, e.count, byName[e.name].n);
  }
  if (pts > B.points) errors.push(`El ejército suma ${pts} puntos y el máximo de ${size} es ${B.points}.`);
  for (const [n, v] of Object.entries(byName)) { const lim = v.epic ? 1 : B.unitLimit * ((v.battleline || v.transport) ? 2 : 1); if (v.n > lim) errors.push(`${n}: ${v.n} unidades con la misma ficha; el límite es ${lim}.`); }
  return { ok: !errors.length, errors, points: pts, limits: B };
}

// ===== Reglas de composición de ejército por facción (army_rules_11e.json): Freeblades, Dreadblades, Daemonic Pact, Cult of the Dark Gods, Assigned Agents,
// Disparate Paths, Anathema Psykana, Pact of Sorcery, Pact of Decay. entry: { name, points?, keywords?, warlord?, enhancement? }; ctx: { faction, size }
const up = a => (a || []).map(k => String(k).toUpperCase());
function validateArmy(list, size, db, ctx = {}) {
  const D = Array.isArray(db) ? db : Object.values(db || {}), errors = [], F = String(ctx.faction || '').toUpperCase();
  const info = list.map(e => { const sh = D.find(u => u.name === e.name) || {}; const fk = up(sh.faction_keywords), kk = up(e.keywords || sh.keywords), all = fk.concat(kk).join('|');
    return { e, fk, kk, all, pts: e.points != null ? e.points : (sh.points || 0), has: k => fk.includes(k) || kk.includes(k) || new RegExp('(^|[^A-Z])' + k + '([^A-Z]|$)').test(all) }; });
  // Habilidades de construcción de ejército: «cannot be selected as your WARLORD» / «cannot be given Enhancements» (Loyal Protector, A Class of Their Own…)
  for (const i of info) { const sh = D.find(u => u.name === i.e.name) || {}; const tx = ((sh.rules && sh.rules.abilities) || []).map(a => String(a && a.text || '')).join(' ');
    if (i.e.warlord && /cannot be selected as your warlord/i.test(tx)) errors.push(`${i.e.name}: no puede ser tu WARLORD.`);
    if (i.e.enhancement && /cannot be given (?:an )?enhancements?/i.test(tx)) errors.push(`${i.e.name}: no puede recibir Mejoras.`); }
  const cap = { INCURSION: 250, 'STRIKE FORCE': 500, ONSLAUGHT: 750 }[String(size).toUpperCase()];
  const unal = info.filter(i => i.fk.includes('UNALIGNED FORCES'));   // Unaligned Forces: se pueden incluir aunque no tengan la Facción elegida; tope combinado por tamaño; ninguno puede ser WARLORD
  const unCap = { INCURSION: 250, 'STRIKE FORCE': 500, ONSLAUGHT: 1000 }[String(size).toUpperCase()];
  if (unCap != null && unal.reduce((s, i) => s + i.pts, 0) > unCap) errors.push(`Unaligned Forces: máximo ${unCap} pts combinados en ${size} (llevas ${unal.reduce((s, i) => s + i.pts, 0)}).`);
  for (const i of unal) if (i.e.warlord) errors.push(`${i.e.name}: un modelo Unaligned Forces no puede ser tu WARLORD.`);
  const foreign = info.filter(i => !i.fk.includes(F) && !i.fk.includes('UNALIGNED FORCES'));
  const noWE = (arr, why) => arr.forEach(i => { if (i.e.warlord) errors.push(`${i.e.name}: ${why} no puede ser tu WARLORD.`); if (i.e.enhancement) errors.push(`${i.e.name}: ${why} no puede recibir Mejoras.`); });
  if (['SCINTILLATING LEGIONS', 'PLAGUE LEGIONS', 'LEGIONS OF EXCESS', 'BLOOD LEGIONS', 'ANATHEMA PSYKANA', 'HARLEQUINS', 'YNNARI'].includes(F)) errors.push(`No puedes seleccionar ${F} como Facción del Ejército.`);
  for (const i of info) if (i.fk.includes('ANATHEMA PSYKANA') || i.has('ANATHEMA PSYKANA')) { if (i.e.warlord) errors.push(`${i.e.name}: un modelo ANATHEMA PSYKANA no puede ser tu WARLORD.`); }
  // Deathwatch Support · Mission Tactics · Deathwatch Allies (v1.7): hasta 1 KILL TEAM y 1 CHARACTER DEATHWATCH aunque no compartan la Facción de Capítulo; ningún DEATHWATCH puede ser WARLORD; solo llevan mejoras de este destacamento
  { const dl = [].concat(ctx.detachments || ctx.detachment || []).filter(Boolean).map(x => String(x).toLowerCase()); if (dl.includes('deathwatch support') && F !== 'DEATHWATCH') {
      const dw = info.filter(i => i.fk.includes('DEATHWATCH') && !i.fk.includes(F)); const isK = i => i.has('KILL TEAM'), isC = i => i.has('CHARACTER');   // una unidad KILL TEAM y CHARACTER ocupa el hueco que quede libre
      const kOnly = dw.filter(i => isK(i) && !isC(i)), cOnly = dw.filter(i => isC(i) && !isK(i)), both = dw.filter(i => isK(i) && isC(i)), none = dw.filter(i => !isK(i) && !isC(i));
      if (kOnly.length > 1) errors.push(`Deathwatch Allies: ${kOnly.length} unidades DEATHWATCH KILL TEAM; el máximo es 1.`); if (cOnly.length > 1) errors.push(`Deathwatch Allies: ${cOnly.length} unidades DEATHWATCH CHARACTER; el máximo es 1.`);
      if (kOnly.length <= 1 && cOnly.length <= 1 && kOnly.length + cOnly.length + both.length > 2) errors.push('Deathwatch Allies: solo se permite una unidad DEATHWATCH KILL TEAM y una DEATHWATCH CHARACTER.');
      for (const i of none) errors.push(`${i.e.name}: Deathwatch Allies solo permite una unidad DEATHWATCH KILL TEAM y una DEATHWATCH CHARACTER.`);
      for (const i of dw) if (i.e.warlord) errors.push(`${i.e.name}: un modelo DEATHWATCH no puede ser tu WARLORD.`); }
    if (dl.length) for (const i of info) if (i.fk.includes('DEATHWATCH') && i.e.enhancement && i.e.enhancement.detachment && String(i.e.enhancement.detachment).toLowerCase() !== 'deathwatch support' && dl.includes('deathwatch support') && F !== 'DEATHWATCH') errors.push(`${i.e.name}: las unidades DEATHWATCH solo pueden llevar mejoras del destacamento Deathwatch Support.`); }
  const ex = foreign.filter(i => !(F === 'ADEPTUS CUSTODES' && i.has('ANATHEMA PSYKANA')) && !(F === 'ASURYANI' && i.has('HARLEQUINS')) && !(F === 'AELDARI' && i.has('HARLEQUINS')));
  const allHas = k => info.length > 0 && info.every(i => i.has(k));
  // Freeblades / Dreadblades
  const knights = (kind, army, big, small, n) => { const ex2 = ex.filter(i => i.has(kind)); if (!ex2.length) return; if (F === kind) return;
    if (!allHas(army)) { errors.push(`${kind === 'IMPERIAL KNIGHTS' ? 'Freeblades' : 'Dreadblades'}: todos los modelos del ejército deben tener la palabra clave ${army}.`); return; }
    const t = ex2.filter(i => i.has('TITANIC') && i.has(kind)), a = ex2.filter(i => i.has(small));
    if (ex2.length !== t.length + a.length) errors.push(`${kind}: solo se permite 1 modelo TITANIC ${kind} o hasta 3 ${small}.`);
    if (t.length > 1 || a.length > 3 || (t.length && a.length)) errors.push(`${kind === 'IMPERIAL KNIGHTS' ? 'Freeblades' : 'Dreadblades'}: puedes incluir 1 modelo TITANIC ${kind} o hasta 3 ${small}, no ambos ni más.`);
    noWE(ex2, kind === 'IMPERIAL KNIGHTS' ? 'Freeblades' : 'Dreadblades'); };
  knights('IMPERIAL KNIGHTS', 'IMPERIUM', 'TITANIC', 'ARMIGER'); knights('CHAOS KNIGHTS', 'CHAOS', 'TITANIC', 'WAR DOG');
  // Daemonic Pact
  const ld = ex.filter(i => i.has('LEGIONES DAEMONICA'));
  if (ld.length && F !== 'LEGIONES DAEMONICA') {
    if (!info.filter(i => !i.has('LEGIONES DAEMONICA')).every(i => i.has('CHAOS KNIGHTS') || i.has('HERETIC ASTARTES'))) errors.push('Daemonic Pact: todos los modelos del ejército deben tener CHAOS KNIGHTS o HERETIC ASTARTES.');
    const pts = ld.reduce((s, i) => s + i.pts, 0); if (cap != null && pts > cap) errors.push(`Daemonic Pact: ${pts} puntos de LEGIONES DAEMONICA; el máximo es ${cap}.`);
    noWE(ld, 'Daemonic Pact');
    for (const g of ['KHORNE', 'TZEENTCH', 'NURGLE', 'SLAANESH']) { const n = ld.filter(i => i.has(g) && !i.has('BATTLELINE')).length, b = ld.filter(i => i.has(g) && i.has('BATTLELINE')).length; if (n > b) errors.push(`Daemonic Pact: unidades ${g} no BATTLELINE (${n}) superan a las BATTLELINE (${b}).`); } }
  // Cult of the Dark Gods
  if (F === 'HERETIC ASTARTES') { const OK = ['KHORNE BERZERKERS', 'RUBRIC MARINES', 'PLAGUE MARINES', 'NOISE MARINES']; const cu = foreign.filter(i => OK.includes(String(i.e.name).toUpperCase()));
    const pts = cu.reduce((s, i) => s + i.pts, 0); if (cap != null && pts > cap) errors.push(`Cult of the Dark Gods: ${pts} puntos; el máximo es ${cap}.`); }
  // Corsairs and Travelling Players (Drukhari, Updates 14-10): HARLEQUINS/ANHRATHE hasta 250/500/750 pts combinados; ni WARLORD ni Mejoras
  if (F === 'DRUKHARI') { const ct = info.filter(i => !i.fk.includes('DRUKHARI') && (i.has('HARLEQUINS') || i.has('ANHRATHE'))); if (ct.length) { const pts = ct.reduce((s, i) => s + i.pts, 0); if (cap != null && pts > cap) errors.push(`Corsairs and Travelling Players: ${pts} puntos de HARLEQUINS/ANHRATHE; el máximo es ${cap}.`); noWE(ct, 'Corsairs and Travelling Players'); } }
  // Titanic Support (Adeptus Titanicus Faction Pack 1.0): con todos los modelos IMPERIUM (CHAOS si son Titanicus Traitoris) se puede incluir 1 modelo ADEPTUS TITANICUS / TITANICUS TRAITORIS aunque no tenga la Facción elegida
  { const ti = info.filter(i => i.fk.includes('ADEPTUS TITANICUS') || i.fk.includes('TITANICUS TRAITORIS')); if (ti.length && F !== 'ADEPTUS TITANICUS' && F !== 'TITANICUS TRAITORIS') { const trait = ti.some(i => i.fk.includes('TITANICUS TRAITORIS')), need = trait ? 'CHAOS' : 'IMPERIUM';
      if (!info.filter(i => !ti.includes(i)).every(i => i.has(need))) errors.push(`Titanic Support: todos los modelos del ejército deben tener la palabra clave ${need}.`); if (ti.length > 1) errors.push('Titanic Support: solo puedes incluir 1 modelo Adeptus Titanicus (Titanicus Traitoris).'); } }
  // Assigned Agents
  const ag = ex.filter(i => i.has('AGENTS OF THE IMPERIUM'));
  if (ag.length && F !== 'AGENTS OF THE IMPERIUM') { if (!allHas('IMPERIUM')) errors.push('Assigned Agents: todos los modelos del ejército deben tener la palabra clave IMPERIUM.');
    const L = { INCURSION: [1, 1, 1], 'STRIKE FORCE': [2, 2, 1], ONSLAUGHT: [3, 3, 2] }[String(size).toUpperCase()] || null;
    if (L) { const nonT = ag.filter(i => !i.has('DEDICATED TRANSPORT')), c = (k) => nonT.filter(i => i.has(k)).length; const exAg = Math.min(nonT.filter(i => i.has('INQUISITORIAL AGENTS')).length, nonT.filter(i => i.has('INQUISITOR')).length);   // Updates 14-10: por cada INQUISITOR, una unidad INQUISITORIAL AGENTS que no cuenta para el límite RETINUE
      const r = c('RETINUE') - exAg, ch = c('CHARACTER'), rq = c('REQUISITIONED');
      if (r > L[0]) errors.push(`Assigned Agents: ${r} unidades RETINUE; el máximo es ${L[0]}.`); if (ch > L[1]) errors.push(`Assigned Agents: ${ch} unidades CHARACTER; el máximo es ${L[1]}.`); if (rq > L[2]) errors.push(`Assigned Agents: ${rq} unidades REQUISITIONED; el máximo es ${L[2]}.`); } }
  return { ok: !errors.length, errors };
}
// 25.04 Select Enhancements / Select Units (Warlord). roster: [{ name, keywords?, faction_keywords?, enhancement?:{name,upgrade?}, warlord? }]
function validateRoster(roster, size, db, ctx = {}) {
  const B = BATTLE_SIZES[String(size).toUpperCase()] || BATTLE_SIZES[size], errors = [], D = Array.isArray(db) ? db : Object.values(db || {}), F = String(ctx.faction || '').toUpperCase();
  const sh = e => D.find(u => u.name === e.name) || {}, kw = e => (e.keywords || sh(e).keywords || []).map(k => String(k).toUpperCase()), fk = e => (e.faction_keywords || sh(e).faction_keywords || []).map(k => String(k).toUpperCase());
  if (!B) return { ok: false, errors: ['Tamaño de batalla desconocido: ' + size] };
  // 25.03/25.04: la suma de Detachment Points de los destacamentos elegidos no puede superar los DP del tamaño de batalla; no se repite destacamento
  { const dl = [].concat(ctx.detachments || ctx.detachment || []).filter(Boolean).map(x => String(x).toLowerCase()); if (dl.length) { let tot = 0; const seenD = new Set();
      try { const raw = require('./detachments_raw.json'); for (const n of dl) { if (seenD.has(n)) errors.push(`No puedes repetir el destacamento «${n}».`); seenD.add(n); const d = raw.find(x => String(x.name).toLowerCase() === n); if (d && d.dp != null) tot += +d.dp; } } catch (e) {}
      if (tot > B.dp) errors.push(`Los destacamentos suman ${tot} DP; el límite de ${size} es ${B.dp}.`); } }
  const enh = roster.filter(e => e.enhancement), names = {};
  // «Enhancements selected from this detachment do not count towards the total number of enhancements in your army» (p. ej. Sanctified Orators)
  const exempt = new Set(); { const dl = [].concat(ctx.detachments || ctx.detachment || []).map(x => String(x).toLowerCase()); try { for (const d of require('./detachments_raw.json')) if (dl.includes(String(d.name).toLowerCase()) && /Enhancements selected from this detachment do not count towards the total number of Enhancements/i.test(String(d.rule || ''))) (d.enhancements || []).forEach(x => exempt.add(String(x.name).toLowerCase())); } catch (e) { /* sin datos */ } }
  const counted = enh.filter(e => !exempt.has(String(e.enhancement.name).toLowerCase()) && !(e.enhancement.upgrade && (names[e.enhancement.name] = (names[e.enhancement.name] || 0) + 1) > 1));
  if (counted.length > B.enhancements) errors.push(`${counted.length} mejoras; el límite de ${size} es ${B.enhancements}.`);
  // Headhunter Task Force: hasta tres unidades TANK ACE (ADEPTUS ASTARTES VEHICLE, sin FORTIFICATION, DROP POD, WALKER ni FLY) ganan CHARACTER (pueden recibir mejoras y ser WARLORD)
  const headhunter = /^HEADHUNTER TASK FORCE$/i.test(String(ctx.detachment || '').trim()), isAce = e => kw(e).includes('VEHICLE') && (fk(e).includes('ADEPTUS ASTARTES') || kw(e).includes('ADEPTUS ASTARTES')) && !['FORTIFICATION', 'DROP POD', 'WALKER', 'FLY'].some(k => kw(e).includes(k));
  const houndpack = /^HOUNDPACK LANCE$/i.test(String(ctx.detachment || '').trim()), isDog = e => kw(e).includes('WAR DOG');   // Houndpack Lance (v1.7): se eligen tres unidades WAR DOG que ganan CHARACTER (mejoras y WARLORD)
  if (houndpack && roster.filter(isDog).length < 3) errors.push('Houndpack Lance: el ejército debe incluir tres o más unidades WAR DOG.');
  const dogN = houndpack ? roster.filter(e => (e.enhancement || e.warlord) && !kw(e).includes('CHARACTER') && isDog(e)).length : 0;
  const aceN = headhunter ? roster.filter(e => (e.enhancement || e.warlord) && !kw(e).includes('CHARACTER') && isAce(e)).length : 0;
  const seen = {}; for (const e of enh) { const n = e.enhancement.name, up = !!e.enhancement.upgrade; seen[n] = (seen[n] || 0) + 1;
    if (!up && seen[n] > 1) errors.push(`La mejora «${n}» no puede repetirse.`); if (up && seen[n] > 3) errors.push(`La Upgrade «${n}» no puede incluirse más de 3 veces.`);
    if (((sh(e).rules || {}).abilities || []).some(a => /cannot be given (?:an? )?enhancements?\b/i.test(String(a.text || '')))) errors.push(`${e.name}: no puede recibir mejoras (habilidad de la unidad).`); else if (kw(e).includes('EPIC HERO')) errors.push(`${e.name}: un EPIC HERO no puede recibir mejoras.`); else if (!up && !kw(e).includes('CHARACTER') && !(headhunter && isAce(e) && aceN <= 3) && !(houndpack && isDog(e) && dogN <= 3)) errors.push(`${e.name}: solo una unidad CHARACTER puede recibir mejoras (salvo Upgrade).`); }
  { const lim = {};   // «You cannot include more than one X unit in your army» (Chosen of the Emperor)
    for (const e of roster) for (const ab of ((sh(e).rules || {}).abilities || [])) { const m = /^you cannot include more than (one|two|three|\d+) ([A-Z0-9'\u2019 -]+?) units? in your army\.?$/i.exec(String(ab.text || '').replace(/\s+/g, ' ').trim()); if (!m) continue;
      const mx = { one: 1, two: 2, three: 3 }[m[1].toLowerCase()] || +m[1], nm = m[2].replace(/\u2019/g, "'").toUpperCase(); lim[nm] = mx; }
    for (const nm of Object.keys(lim)) { const n = roster.filter(e => String(e.name || '').replace(/\u2019/g, "'").toUpperCase() === nm).length; if (n > lim[nm]) errors.push(`${nm}: no puede haber más de ${lim[nm]} unidad(es) en tu ejército (habilidad de la unidad).`); } }
  // Restricción de Capítulo del destacamento (v1.7): «Your army can include X units, but it cannot include any ADEPTUS ASTARTES units drawn from any other Chapter.»
  { const dn = String(ctx.detachment || '').trim().toLowerCase().replace(/[^a-z0-9]/g, ''); let rtxt = ''; try { const dd = require('./detachments_raw.json').find(x => String(x.name).toLowerCase().replace(/[^a-z0-9]/g, '') === dn); rtxt = dd ? String(dd.rule || '') : ''; } catch (e) { /* sin datos */ }
    const rm = /restrictions?:?\s*your army can include \[?([A-Za-z' ]+?)\]? units?, but it cannot include any \[?adeptus astartes\]? units drawn from any \[?other chapter\]?/i.exec(rtxt.replace(/[\u2019\u2018]/g, "'"));
    if (rm) { const CH = ['ULTRAMARINES', 'BLOOD ANGELS', 'DARK ANGELS', 'SPACE WOLVES', 'BLACK TEMPLARS', 'IRON HANDS', 'RAVEN GUARD', 'SALAMANDERS', 'WHITE SCARS', 'IMPERIAL FISTS', 'CRIMSON FISTS', 'DEATHWATCH'], mine = rm[1].trim().toUpperCase();
      for (const e of roster) { const ks = new Set([].concat(fk(e), kw(e)).map(x => String(x).toUpperCase())); if (!ks.has('ADEPTUS ASTARTES') && !CH.some(c => ks.has(c))) continue; const other = CH.filter(c => c !== mine && ks.has(c)); if (other.length) errors.push(`${e.name}: el destacamento solo admite unidades ${mine} (no puede incluir unidades ADEPTUS ASTARTES de otro Capítulo: ${other.join(', ')}).`); } } }
  const w = roster.filter(e => e.warlord); if (w.length !== 1) errors.push('Debe haber exactamente una unidad como tu WARLORD.');
  for (const e of w) { if (((sh(e).rules || {}).abilities || []).some(a => /cannot be selected (?:to be|as) your warlord/i.test(String(a.text || '').replace(/[\u2019\u2018]/g, "'")))) errors.push(`${e.name}: no puede ser seleccionado como tu WARLORD (habilidad de la unidad).`); if (!kw(e).includes('CHARACTER') && !(headhunter && isAce(e) && aceN <= 3) && !(houndpack && isDog(e) && dogN <= 3) && !(fk(e).includes('ADEPTUS TITANICUS') || fk(e).includes('TITANICUS TRAITORIS')) /* Towering Example */) errors.push(`${e.name}: el WARLORD debe ser una unidad CHARACTER.`); if (F && !fk(e).includes(F) && !(F === 'ADEPTUS ASTARTES' && fk(e).includes('ADEPTUS ASTARTES'))) errors.push(`${e.name}: el WARLORD debe tener la palabra clave de tu facción (${F}).`); }
  return { ok: !errors.length, errors };
}
// Boarding Actions (Wahapedia 10ed): «Mustering a Boarding Patrol». roster: [{name, models?}]. Solo las unidades listadas pueden incluirse.
const BOARDING_PATROL = {
  'STARFIRE CADRE': { groups: [ { max: 2, dup: false, units: ['CADRE FIREBLADE', 'DARKSTRIDER', 'ETHEREAL'] }, { each: 3, units: [['BREACHER TEAM', 10], ['PATHFINDER TEAM', [5, 10]], ['STRIKE TEAM', 10]] }, { each: 1, units: [['KROOT CARNIVORES', 10], ['STEALTH BATTLESUITS', 3], ['VESPID STINGWINGS', 5]] }, { max: 1, units: [['CRISIS FIREKNIFE BATTLESUITS', 3], ['CRISIS STARSCYTHE BATTLESUITS', 3], ['CRISIS SUNFORGE BATTLESUITS', 3]] } ] },
  'KROOT RAIDING PARTY': { groups: [ { max: 2, dup: false, units: ['KROOT FLESH SHAPER', 'KROOT TRAIL SHAPER', 'KROOT WAR SHAPER'] }, { each: 3, units: [['KROOT CARNIVORES', 10]] } ], perCarnivores: [['KROOT FARSTALKERS', 12], ['KROOT HOUNDS', 5], ['KROOTOX RIDERS', 1]] } };
// Boarding Actions 11e: «Mustering a Boarding Patrol» de los 57 destacamentos, interpretado del texto literal (boarding_detachments_11e.json).
// Se aplican: máximos «up to N of [each of] the following», «duplicates are not allowed», tamaños de unidad y topes combinados («*»). Condiciones («if you include…») solo limitan por arriba.
const NUMW = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8 };
const baN = x => String(x).replace(/[\u2019\u2018]/g, "'").replace(/\s+/g, ' ').trim().toUpperCase();
function parseBoardingMuster(lines) {
  const groups = []; let g = null; const notes = [];
  for (let raw of lines) { const l = String(raw).replace(/\s+/g, ' ').trim(); if (!l) continue;
    let m = /^(?:if .*?,\s*)?you can include up (?:to|lo) (\w+)\s+(of each|of)?\s*(?:the following)?\s*(units?|\(duplicates? (?:are )?not allowed\))?.*?(\(duplicates? (?:are )?not allowed\))?\s*(?:if .*)?:?\s*$/i.exec(l);
    if (/^(?:if .*?,\s*)?you can include up (?:to|lo) /i.test(l) && /following/i.test(l)) { const mm = /up (?:to|lo) (\w+)/i.exec(l); const n = NUMW[mm[1].toLowerCase()] ?? (+mm[1] || 1); g = { max: n, each: /of each/i.test(l), dup: !/duplicates? (?:are )?not allowed/i.test(l), cond: /^if |if you include/i.test(l) ? l : null, units: [] }; groups.push(g); continue; }
    if (/^for each .* you include/i.test(l)) { g = { max: 99, each: true, dup: true, cond: l, units: [], perUnit: true }; groups.push(g); notes.push(l); continue; }
    if (/^\*\s*the (?:combined )?total number|^\*\s*you can only include|^\*the combined/i.test(l) || /^when mustering your force|^if you include \w+ or more|^all of the adeptus astartes|^when selecting this detachment|^your army can include|^if you include only/i.test(l)) { notes.push(l); continue; }
    if (!g) continue;
    const um = /^([A-Z0-9\u00c0-\u017f'\u2019.\- ]+?)\s*(\*)?\s*(?:\(([^)]*)\))?\s*(\*)?\.?$/.exec(l.replace(/mode1/i, 'model').replace(/\bl\b/g, '1')); if (!um || !/[A-Z]/.test(um[1])) continue;
    const sz = um[3] ? (um[3].match(/\d+/g) || []).map(Number) : []; const excl = /excluding/i.test(um[3] || '');
    g.units.push({ name: baN(um[1]), sizes: excl ? [] : sz, star: !!(um[2] || um[4]), excl: excl ? um[3] : null }); }
  return { groups: groups.filter(x => x.units.length), notes };
}
function boardingSpec(detachment) {
  let d; try { d = require('./boarding_detachments_11e.json'); } catch (e) { return null; }
  const x = d.find(y => baN(y.name) === baN(detachment)); if (!x) return null; const sec = x.sections['Mustering a Boarding Patrol']; if (!sec) return null; return parseBoardingMuster(sec);
}
function validateBoardingGeneric(detachment, roster) {
  const spec = boardingSpec(detachment); if (!spec) return { ok: true, errors: [] };
  const errors = [], key = e => baN(e.name), cnt = {}; for (const e of roster) cnt[key(e)] = (cnt[key(e)] || 0) + 1;
  const kws = e => new Set([].concat(e.keywords || [], e.faction_keywords || []).map(baN));
  const matches = (e, u) => key(e) === u.name || (u.excl && (() => { const k = kws(e); const base = u.name.replace(/\s*\(.*$/, ''); return k.size && base.split(' ').every(w => k.has(w)) && !(/excluding ([A-Z ]+)/i.exec(u.excl) || [, ''])[1].trim().split(/ and |, /).some(x => x && k.has(baN(x.replace(/ units?$| models?$/i, '')))); })());
  const seen = new Set();
  for (const g of spec.groups) { const members = roster.filter(e => g.units.some(u => matches(e, u))); members.forEach(e => seen.add(e));
    if (g.perUnit) continue;
    if (g.each) { for (const u of g.units) { const n = roster.filter(e => matches(e, u)).length; if (n > g.max) errors.push(`Boarding Patrol: como máximo ${g.max} unidad(es) de ${u.name}.`); } }
    else if (members.length > g.max) errors.push(`Boarding Patrol: como máximo ${g.max} de ${g.units.map(u => u.name).join(' / ')} (hay ${members.length}).`);
    if (!g.dup) for (const u of g.units) if (roster.filter(e => matches(e, u)).length > 1) errors.push(`Boarding Patrol: ${u.name} no puede repetirse.`);
    for (const u of g.units) if (u.sizes.length) for (const e of roster.filter(x => matches(x, u))) if (e.models != null && !u.sizes.includes(e.models)) errors.push(`Boarding Patrol: ${u.name} debe tener ${u.sizes.join(' o ')} modelos.`);
    for (const u of g.units) if (u.star) { /* tope combinado: se valida abajo */ } }
  // topes combinados «*»: el total de las unidades con * no puede superar el de las unidades sin * del mismo destacamento (texto «cannot be more than the (total )?number of X units»)
  for (const nt of spec.notes) { const m = /^\*\s*the (?:combined )?total number of (?:all of )?these units cannot be more than the (?:total )?number of ([A-Z ,'\u2019-]+?)(?: and ([A-Z' \u2019-]+?))? units?\.?$/i.exec(nt.replace(/\s+/g, ' ')); if (!m) continue;
    const refs = nt.replace(/^.*number of /i, '').replace(/units?\.?$/i, '').split(/,| and /i).map(x => baN(x.replace(/units?$/i, ''))).filter(Boolean).map(x => x.replace(/ UNIT$/, '').replace(/CUSTODIAN WARDEN$/, 'CUSTODIAN WARDENS'));
    const stars = spec.groups.flatMap(g => g.units.filter(u => u.star).map(u => u.name)); const nStar = roster.filter(e => stars.includes(key(e))).length, nRef = roster.filter(e => refs.some(r => key(e) === r || key(e) + 'S' === r || key(e) === r + 'S')).length;
    if (nStar > nRef) errors.push(`Boarding Patrol: ${nStar} unidades con * superan el tope combinado (${nRef}).`); }
  for (const e of roster) if (!seen.has(e)) errors.push(`Boarding Patrol: ${e.name} no puede incluirse en ${detachment}.`);
  return { ok: !errors.length, errors };
}
function validateBoardingPatrol(detachment, roster) {
  const spec = BOARDING_PATROL[String(detachment || '').replace(/\u2019/g, "'").toUpperCase()]; if (!spec) return validateBoardingGeneric(detachment, roster);
  const errors = [], N = e => String(e.name || '').replace(/\u2019/g, "'").toUpperCase(), seen = new Set(), cnt = {}; for (const e of roster) cnt[N(e)] = (cnt[N(e)] || 0) + 1;
  const sizeOk = (e, sz) => e.models == null || (Array.isArray(sz) ? sz.includes(e.models) : e.models === sz);
  for (const g of spec.groups) { const names = g.units.map(u => Array.isArray(u) ? u[0] : u); names.forEach(n => seen.add(n));
    const tot = names.reduce((a, n) => a + (cnt[n] || 0), 0);
    if (g.max != null && tot > g.max) errors.push(`Boarding Patrol: como máximo ${g.max} de ${names.join(' / ')} (hay ${tot}).`);
    if (g.dup === false) for (const n of names) if ((cnt[n] || 0) > 1) errors.push(`Boarding Patrol: ${n} no puede repetirse.`);
    if (g.each != null) for (const n of names) if ((cnt[n] || 0) > g.each) errors.push(`Boarding Patrol: como máximo ${g.each} unidad(es) de ${n}.`);
    for (const u of g.units) if (Array.isArray(u)) for (const e of roster.filter(x => N(x) === u[0])) if (!sizeOk(e, u[1])) errors.push(`Boarding Patrol: ${u[0]} debe tener ${[].concat(u[1]).join(' o ')} modelos.`); }
  if (spec.perCarnivores) { const c = cnt['KROOT CARNIVORES'] || 0; for (const [n, sz] of spec.perCarnivores) { seen.add(n); if ((cnt[n] || 0) > c) errors.push(`Boarding Patrol: como máximo 1 ${n} por cada KROOT CARNIVORES incluida (${c}).`); for (const e of roster.filter(x => N(x) === n)) if (!sizeOk(e, sz)) errors.push(`Boarding Patrol: ${n} debe tener ${sz} modelos.`); } }
  for (const e of roster) if (!seen.has(N(e))) errors.push(`Boarding Patrol: ${e.name} no puede incluirse en ${detachment}.`);
  return { ok: !errors.length, errors };
}
// Requisitos de destacamento: "You must include [A] and/or [B] in your army, and one of those models must be your [WARLORD]" (Aeldari, Yvraine/Yncarne)
function validateDetachmentReq(detachment, roster) {
  const t = JSON.stringify(detachment || {}), m = /You must include \[([^\]]+)\] and\/or \[([^\]]+)\] in your army, and one of those models must be your(?:\s|\\n)*\[WARLORD\]/i.exec(t); if (!m) return { ok: true, errors: [] };
  const need = [m[1], m[2]].map(x => x.toUpperCase()), has = roster.filter(e => need.includes(String(e.name).toUpperCase()));
  const errors = []; if (!has.length) errors.push(`Este destacamento exige incluir ${m[1]} y/o ${m[2]}.`); else if (!has.some(e => e.warlord)) errors.push(`Uno de ${m[1]}/${m[2]} debe ser tu WARLORD.`);
  return { ok: !errors.length, errors };
}
const TAGS = require('./detachment_tags.json'); const TAGS_N = {}; for (const k in TAGS) TAGS_N[k.replace(/’/g, "'").toLowerCase()] = TAGS[k];
// «This detachment has the X tag and cannot be taken with another X detachment» / «You cannot take multiple detachments with the unique keyword»
function validateDetachmentTags(names) { const seen = {}, errors = []; for (const n of names) { const t = TAGS_N[String(n).replace(/’/g, "'").toLowerCase()]; if (!t) continue; if (seen[t]) errors.push(`${n} y ${seen[t]} comparten la etiqueta ${t}: no se pueden llevar juntos.`); else seen[t] = n; } if (new Set(names).size !== names.length) errors.push('No puedes repetir un destacamento.'); return errors; }

// 24.22/24.34 + 19.01: cada unidad guardia admite como máximo un líder y una unidad de apoyo (salvo que se diga lo contrario) y solo puede liderarla quien lo tenga en «leads».
// pairs: [{ leader: ficha, bodyguard: ficha, id: idGuardia }]; cada unidad de apoyo del ejército debe estar adjunta (24.34).
function validateAttach(pairs, army = []) {
  const errors = [], per = {};
  // Captain of the Honour Guard (Cato Sicarius): «If your army includes a MARNEUS CALGAR unit, replace this unit's Leader ability with the Support ability»
  const hasCalgar = army.some(x => /^MARNEUS CALGAR$/i.test(String(x.name || ''))) || pairs.some(p => /^MARNEUS CALGAR$/i.test(String(p.leader.name || '')));
  const effRole = l => (hasCalgar && /^CATO SICARIUS$/i.test(String(l.name || ''))) ? 'SUPPORT' : (l.role || '');
  for (const { leader, bodyguard, id } of pairs) {
    const role = /SUPPORT/i.test(effRole(leader)) ? 'support' : 'leader';
    if (!(leader.leads || []).some(n => String(n).toUpperCase() === String(bodyguard.name).toUpperCase())) errors.push(`${leader.name} no puede liderar ${bodyguard.name}.`);
    const k = id ?? bodyguard.name; per[k] = per[k] || { leader: 0, support: 0 }; if (++per[k][role] > 1) errors.push(`${bodyguard.name}: solo puede tener un ${role === 'support' ? 'apoyo' : 'líder'} adjunto.`);
  }
  const att = new Set(pairs.map(p => p.leader));
  for (const s of army) if (/SUPPORT/i.test(effRole(s)) && !att.has(s)) errors.push(`${s.name} (Support) debe adjuntarse a una unidad guardia (24.34).`);
  return { ok: !errors.length, errors };
}
module.exports = { parseBoardingMuster, boardingSpec, validateAttach, validateDetachmentTags, TAGS, BATTLE_SIZES, validate, validateArmy, validateRoster, validateDetachmentReq, validateBoardingPatrol };
