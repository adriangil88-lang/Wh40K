'use strict';
// Muster Armies — tabla "Select Battle Size" (11ª). Fuente: Core Rules 25.03 (40k.app, texto de la app) contrastada con el artículo oficial de Warhammer Community.
// Un ejército no puede superar ninguno de los valores. El Unit Limit es el máximo de unidades con el mismo nombre de ficha; se duplica para BATTLELINE.
// Pendiente: Detachment Points por destacamento y límite de mejoras (hacen falta los valores DP de cada destacamento: están en la app/Munitorum).
const BATTLE_SIZES = { INCURSION: { points: 1000, dp: 2, enhancements: 2, unitLimit: 2 }, 'STRIKE FORCE': { points: 2000, dp: 3, enhancements: 4, unitLimit: 3 } };
// list: [{ name, count, points?, keywords? }] -> { ok, errors }
function validate(list, size, db) {
  const B = BATTLE_SIZES[size]; if (!B) return { ok: false, errors: ['Tamaño de batalla desconocido: ' + size] };
  const errors = [], byName = {}; let pts = 0;
  const D = Array.isArray(db) ? db : Object.values(db || {});
  for (const e of list) {
    const sheet = D.find(u => u.name === e.name) || {}; const kws = (e.keywords || sheet.keywords || []).map(k => String(k).toUpperCase());
    byName[e.name] = byName[e.name] || { n: 0, battleline: kws.includes('BATTLELINE') }; byName[e.name].n++;
    pts += e.points != null ? e.points : (sheet.points || 0);
  }
  if (pts > B.points) errors.push(`El ejército suma ${pts} puntos y el máximo de ${size} es ${B.points}.`);
  for (const [n, v] of Object.entries(byName)) { const lim = B.unitLimit * (v.battleline ? 2 : 1); if (v.n > lim) errors.push(`${n}: ${v.n} unidades con la misma ficha; el límite es ${lim}.`); }
  return { ok: !errors.length, errors, points: pts, limits: B };
}

// ===== Reglas de composición de ejército por facción (army_rules_11e.json): Freeblades, Dreadblades, Daemonic Pact, Cult of the Dark Gods, Assigned Agents,
// Disparate Paths, Anathema Psykana, Pact of Sorcery, Pact of Decay. entry: { name, points?, keywords?, warlord?, enhancement? }; ctx: { faction, size }
const up = a => (a || []).map(k => String(k).toUpperCase());
function validateArmy(list, size, db, ctx = {}) {
  const D = Array.isArray(db) ? db : Object.values(db || {}), errors = [], F = String(ctx.faction || '').toUpperCase();
  const info = list.map(e => { const sh = D.find(u => u.name === e.name) || {}; const fk = up(sh.faction_keywords), kk = up(e.keywords || sh.keywords), all = fk.concat(kk).join('|');
    return { e, fk, kk, all, pts: e.points != null ? e.points : (sh.points || 0), has: k => fk.includes(k) || kk.includes(k) || new RegExp('(^|[^A-Z])' + k + '([^A-Z]|$)').test(all) }; });
  const cap = { INCURSION: 250, 'STRIKE FORCE': 500, ONSLAUGHT: 750 }[String(size).toUpperCase()];
  const unal = info.filter(i => i.fk.includes('UNALIGNED FORCES'));   // Unaligned Forces: se pueden incluir aunque no tengan la Facción elegida; tope combinado por tamaño; ninguno puede ser WARLORD
  const unCap = { INCURSION: 250, 'STRIKE FORCE': 500, ONSLAUGHT: 1000 }[String(size).toUpperCase()];
  if (unCap != null && unal.reduce((s, i) => s + i.pts, 0) > unCap) errors.push(`Unaligned Forces: máximo ${unCap} pts combinados en ${size} (llevas ${unal.reduce((s, i) => s + i.pts, 0)}).`);
  for (const i of unal) if (i.e.warlord) errors.push(`${i.e.name}: un modelo Unaligned Forces no puede ser tu WARLORD.`);
  const foreign = info.filter(i => !i.fk.includes(F) && !i.fk.includes('UNALIGNED FORCES'));
  const noWE = (arr, why) => arr.forEach(i => { if (i.e.warlord) errors.push(`${i.e.name}: ${why} no puede ser tu WARLORD.`); if (i.e.enhancement) errors.push(`${i.e.name}: ${why} no puede recibir Mejoras.`); });
  if (['SCINTILLATING LEGIONS', 'PLAGUE LEGIONS', 'LEGIONS OF EXCESS', 'BLOOD LEGIONS', 'ANATHEMA PSYKANA', 'HARLEQUINS', 'YNNARI'].includes(F)) errors.push(`No puedes seleccionar ${F} como Facción del Ejército.`);
  for (const i of info) if (i.fk.includes('ANATHEMA PSYKANA') || i.has('ANATHEMA PSYKANA')) { if (i.e.warlord) errors.push(`${i.e.name}: un modelo ANATHEMA PSYKANA no puede ser tu WARLORD.`); }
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
  // Assigned Agents
  const ag = ex.filter(i => i.has('AGENTS OF THE IMPERIUM'));
  if (ag.length && F !== 'AGENTS OF THE IMPERIUM') { if (!allHas('IMPERIUM')) errors.push('Assigned Agents: todos los modelos del ejército deben tener la palabra clave IMPERIUM.');
    const L = { INCURSION: [1, 1, 1], 'STRIKE FORCE': [2, 2, 1], ONSLAUGHT: [3, 3, 2] }[String(size).toUpperCase()] || null;
    if (L) { const nonT = ag.filter(i => !i.has('DEDICATED TRANSPORT')), c = (k) => nonT.filter(i => i.has(k)).length; const r = c('RETINUE'), ch = c('CHARACTER'), rq = c('REQUISITIONED');
      if (r > L[0]) errors.push(`Assigned Agents: ${r} unidades RETINUE; el máximo es ${L[0]}.`); if (ch > L[1]) errors.push(`Assigned Agents: ${ch} unidades CHARACTER; el máximo es ${L[1]}.`); if (rq > L[2]) errors.push(`Assigned Agents: ${rq} unidades REQUISITIONED; el máximo es ${L[2]}.`); } }
  return { ok: !errors.length, errors };
}
module.exports = { BATTLE_SIZES, validate, validateArmy };
