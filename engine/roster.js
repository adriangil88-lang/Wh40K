'use strict';
// Fábrica de unidades a partir de units_db.json (fichas OCR + guía de peanas v1.2).
const { mkModel, mkUnit } = require('./unit');
const MM = 1 / 25.4;
const num = v => { const m = /(\d+)\+?/.exec(String(v ?? '')); return m ? +m[1] : null; };
const inch = v => { const m = /(\d+)"/.exec(String(v ?? '')); return m ? +m[1] : null; };
function loadDB(db) { if (db && typeof db === 'object') return db; return require('./units_db.json'); }
function findSheet(db, name) {
  const k = s => s.toUpperCase().replace(/[^A-Z0-9]/g, '');
  return db.find(d => k(d.name) === k(name)) || null;
}
function weaponOf(w, melee) {
  return { name: w.name, range: melee ? 'Melee' : inch(w.range), A: w.A, skill: w[melee ? 'WS' : 'BS'], S: w.S, AP: +w.AP || 0, D: w.D, abilities: (w.abilities || []).slice(), melee };
}
// Equipo por defecto: "Bolt Pistol; Boltgun; Close Combat Weapon. The X is equipped with: ..." → {modelName|'*': [items]}
function parseEquipped(txt) {   // compat: { '*': [...], 'nombre': [...] } (solo entradas "The X is equipped with")
  const out = {}; if (!txt) return out;
  let t = txt.replace(/\s+/g, ' ').split(/ This (?:unit|model) can (?:be )?(?:led|lead)|LED BY|LEADER/)[0];
  const parts = t.split(/The ([^.:]+?) (?:is|are) equipped with:/);
  const items = x => x.split(/[;.]/).map(s => s.trim().toLowerCase()).filter(Boolean);
  out['*'] = items(parts[0]);
  for (let i = 1; i < parts.length; i += 2) out[parts[i].trim().toLowerCase()] = items(parts[i + 1] || '');
  return out;
}
// Equipo por modelo: texto sin clave = modelos no cubiertos; "The X"/"Every X" = todos los X; "N X" = los N primeros X sin asignar.
const sgN = s => String(s || '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\bmen\b/g, 'man').replace(/ies\b/g, 'y').replace(/(\w{3,})[sz]\b/g, '$1').replace(/\s+/g, ' ').trim();
const itemsOf = x => x.split(/[;.]/).map(s => s.trim().toLowerCase().replace(/-\s+/g, '-')).filter(Boolean);
function assignLoadouts(txt, names) {
  if (!txt) return names.map(() => null);
  const t = String(txt).replace(/\s+/g, ' ').split(/ This (?:unit|model) can (?:be )?(?:led|lead)|LED BY|LEADER/)[0];
  const re = /(?:^|(?<=[.;] )|\s)(?:(The|Every|Each)|(\d+))\s+([A-Za-z’'\- ]+?)\s+(?:is|are)\s+equipped with:/g; const ents = []; let last = 0, m, un = null;
  const ms = [...t.matchAll(re)];
  if (!ms.length) { const it = itemsOf(t); return names.map(() => it.length ? it : null); }
  un = itemsOf(t.slice(0, ms[0].index));
  ms.forEach((mm, k) => { const end = k + 1 < ms.length ? ms[k + 1].index : t.length; ents.push({ kind: mm[1] ? 'all' : 'count', n: mm[2] ? +mm[2] : 0, name: sgN(mm[3]), items: itemsOf(t.slice(mm.index + mm[0].length, end)) }); });
  const out = names.map(() => undefined); const nn = names.map(sgN);
  const generic = e => /^(model|this model|unit)$/.test(e.name);
  for (const e of ents.filter(e => e.kind === 'all')) nn.forEach((x, i) => { if (out[i] === undefined && (generic(e) || x === e.name || e.name.includes(x))) out[i] = e.items; });
  for (const e of ents.filter(e => e.kind === 'count')) { let left = e.n; nn.forEach((x, i) => { if (left > 0 && out[i] === undefined && (x === e.name || e.name.includes(x))) { out[i] = e.items; left--; } }); }
  return out.map(x => x === undefined ? (un.length ? un : null) : x);
}
const lev = (a, b) => { const d = Array.from({ length: a.length + 1 }, (_, i) => [i]); for (let j = 1; j <= b.length; j++) d[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[a.length][b.length]; };
const wfuzzy = (a, b) => { const f = s => s.replace(/[^a-z]/g, ''); a = f(a); b = f(b); if (!a || !b) return false; if (a === b) return true; const n = Math.min(a.length, b.length); if (n >= 6 && (a.includes(b) || b.includes(a))) return true; if (n < 7) return false; return lev(a, b) <= (n >= 12 ? 2 : 1) || (a.startsWith(b.slice(0, n - 2)) || b.startsWith(a.slice(0, n - 2))) && Math.abs(a.length - b.length) <= 3; };   // tolera OCR (Chaimsword ~ Chainsword, Death Cultblades)
const wbase = n => n.split(/\s[–-]\s/)[0].trim().toLowerCase();
function baseDims(b) {
  if (!b) return { r: null, len: 0, hull: false };
  if (b.kind === 'round') return { r: b.mm * MM / 2, len: 0 };
  if (b.kind === 'oval') return { r: b.mm * MM / 2, len: (b.mm2 - b.mm) * MM };
  return { r: null, len: 0, hull: b.kind === 'hull' };   // hull/flying: dimensión del modelo 3D (se resuelve al enlazar el modelo)
}
// Plan de composición: alternativas ("1 X and 9 Y" OR "2 X and 18 Y"), rangos ("4-9 Y"), líneas de equipo/nota descartadas.
const COMP_FIX = {   // fichas con la composición truncada en units_db (verificado en Wahapedia 10e)
  'SISTERS NOVITIATE SQUAD': [[{ n: '1', model: 'Novitiate Superior' }, { n: '9', model: 'Sisters Novitiate' }]],
  'FIRE DRAGONS': [[{ n: '1', model: 'Fire Dragon Exarch' }, { n: '4-9', model: 'Fire Dragons' }]],
  'CORSAIR VOIDSCARRED': [[{ n: '1', model: 'Voidscarred Felarch' }, { n: '4-9', model: 'Corsair Voidscarred' }]],
  'DEATH KORPS GRENADIER SQUAD': [[{ n: '1', model: 'Grenadier Sergeant' }, { n: '9', model: 'Grenadiers' }]] };
function compPlan(d) {
  const SKIP = /[\[\]]|(?:\bis|\bare) equipped|equipped with|can only contain|one of the following|^\d+ models?\b|^if\b|^this\b|\bmodels?\b|\bor\b/i;
  const clean = s => String(s || '').replace(/&x20;/g, ' ').replace(/\(.*$/, '').replace(/\*/g, '').replace(/\s+/g, ' ').trim();
  let alts;
  if (COMP_FIX[String(d.name).toUpperCase()]) alts = COMP_FIX[String(d.name).toUpperCase()];
  else { alts = [[]]; for (const c of (d.composition || [])) { const m = clean(c.model); if (/^OR$/i.test(m)) { alts.push([]); continue; } const first = alts[alts.length - 1].length === 0; if (SKIP.test(m) || (!first && /,/.test(m))) continue; alts[alts.length - 1].push(c); } }
  const out = alts.filter(a => a.length).map(lines => { const segs = [];
    for (const c of lines) { const mr = /^(\d+)(?:\s*-\s*(\d+))?/.exec(String(c.n).trim()), cn = mr ? +mr[1] : 1, cx = mr && mr[2] ? +mr[2] : cn; const mod = clean(c.model); let any = false;
      if (/,|\band\s+\d/i.test(mod)) { const txt = (cn + ' ' + mod); for (const t of txt.matchAll(/(?:^|,\s*|\band\s+)(\d+)(?:\s*-\s*(\d+))?\s+(.+?)(?=,\s*\d|\s+and\s+\d|$)/gi)) { const a = +t[1], b = t[2] ? +t[2] : a; if (b === 0) continue; segs.push({ name: t[3].trim().toLowerCase(), min: a, max: b }); any = true; } }
      if (!any) { if (cx === 0) continue; segs.push({ name: mod.toLowerCase(), min: cn, max: cx }); } }
    return { segs, min: segs.reduce((s, x) => s + x.min, 0), max: segs.reduce((s, x) => s + x.max, 0) }; });
  if (!out.length) return { alts: [{ segs: [], min: 1, max: 99 }], min: 1, max: 99 };
  return { alts: out, min: Math.min(...out.map(a => a.min)), max: Math.max(...out.map(a => a.max)) };
}
function compNamesFor(plan, total) {   // nombre de modelo por posición para un tamaño dado
  const alt = plan.alts.find(a => total >= a.min && total <= a.max) || plan.alts.reduce((b, a) => Math.abs(a.min - total) < Math.abs(b.min - total) ? a : b);
  let extra = Math.max(0, total - alt.min); const names = [];
  for (const s of alt.segs) { let n = s.min; if (extra > 0 && s.max > s.min) { const add = Math.min(extra, s.max - s.min); n += add; extra -= add; } for (let k = 0; k < n; k++) names.push(s.name); }
  while (names.length < total) names.push(alt.segs.length ? alt.segs[alt.segs.length - 1].name : '');
  return names;
}
function sizeRange(d) { const p = compPlan(d); return { min: p.min, max: p.max, sizes: p.alts.length > 1 ? p.alts.map(a => [a.min, a.max]) : null }; }
// "This model has a transport capacity of 12 ADEPTUS ASTARTES INFANTRY models. It cannot transport JUMP PACK, WULFEN ... models" → { n, allow(unit) }
// Capacidades de transporte que faltan en units_db (no vienen en «equipped»): texto literal de la imagen trasera de la hoja de datos (caja TRANSPORT) o, si la imagen no la trae, de wahapedia 11ª
const CAP_OVR = {
  'DROP POD|ADEPTUS ASTARTES': "transport capacity of 12 ADEPTUS ASTARTES INFANTRY models. It cannot transport CENTURION, GRAVIS, JUMP PACK, WULFEN or TERMINATOR models.",   // imagen trasera
  'RAZORBACK|ADEPTUS ASTARTES': "transport capacity of 6 ADEPTUS ASTARTES INFANTRY models. It cannot transport JUMP PACK, WULFEN, PHOBOS, GRAVIS, CENTURION, TERMINATOR or TACTICUS models.",   // imagen trasera (+ excepción TACTICUS CHARACTER, ver abajo)
  'RAZORBACK|GREY KNIGHTS': "transport capacity of 6 GREY KNIGHTS INFANTRY models. It cannot transport TERMINATOR models.",   // imagen trasera
  'THUNDERHAWK GUNSHIP|ADEPTUS ASTARTES': "transport capacity of 30 ADEPTUS ASTARTES INFANTRY or ADEPTUS ASTARTES MOUNTED models."   // wahapedia 11ª (la imagen trasera no trae la caja TRANSPORT)
};
function parseCapacity(d) {
  const ovKey = String(d.name || '').toUpperCase() + '|' + String((d.faction_keywords || [])[0] || '').toUpperCase();
  if (/^MANTA\|/i.test(ovKey)) {   // imagen trasera: 200 T’AU EMPIRE INFANTRY o TACTICAL DRONE; 4 DEVILFISH, SKY RAY GUNSHIP o HAMMERHEAD; 8 BATTLESUIT con W ≤ 9 (tres reservas independientes)
    const K = u => (u.keywords || []).map(k => String(k).toUpperCase()), hasK = (u, k) => K(u).some(z => z === k || z.split(' ').includes(k));
    const isVeh = u => hasK(u, 'DEVILFISH') || hasK(u, 'SKY RAY GUNSHIP') || (hasK(u, 'SKY') && hasK(u, 'RAY')) || hasK(u, 'HAMMERHEAD'), isBS = u => hasK(u, 'BATTLESUIT');
    const nBS = u => (u.models || []).filter(m => !m.destroyed).length;
    return { n: 200, text: 'transport capacity of all of the following: 200 T’AU EMPIRE INFANTRY or TACTICAL DRONE models; 4 DEVILFISH, SKY RAY GUNSHIP or HAMMERHEAD models; 8 BATTLESUIT models with a Wounds characteristic of 9 or less',
      slots: u => (isVeh(u) || isBS(u) ? 0 : (u.models || []).filter(m => !m.destroyed).length),
      extra: (emb, u) => emb.concat([u]).filter(isVeh).length <= 4 && emb.concat([u]).filter(isBS).reduce((s, x) => s + nBS(x), 0) <= 8,
      allow: u => (isVeh(u) || (isBS(u) && (u.models || []).every(m => (m.prof && m.prof.W != null ? m.prof.W : 0) <= 9)) || ((hasK(u, 'INFANTRY') && K(u).some(k => k === 'T’AU EMPIRE' || k === "T'AU EMPIRE" || k.startsWith('T') && k.endsWith('AU EMPIRE'))) || (hasK(u, 'TACTICAL') && hasK(u, 'DRONE')))) };
  }
  const capAb = ((d.rules && d.rules.abilities) || []).map(a => /transport capacity of/i.test(a.name || '') ? String(a.name) + ': ' + String(a.text || '') : String(a.text || '')).filter(x => /transport capacity of/i.test(x)).join(' ').replace(/[’‘]/g, "'");   // la capacidad suele estar en una habilidad sin nombre de la ficha 11e (no en «equipped»)
  const t = String(CAP_OVR[ovKey] || (/transport capacity of/i.test(d.equipped || '') ? d.equipped : '') || capAb || d.equipped || '').replace(/\s+/g, ' ');
  { const nl = /transport capacity of (\d+) models from the following units: ([A-Z][A-Z' \-,]*?)(?= (?:Before|At|When|Each|This|It)\b|\.|$)/.exec(t);   // Ynnari Venom/Raider: lista de unidades por nombre
    if (nl) { const names = nl[2].split(',').map(s => s.trim().toUpperCase()).filter(Boolean); return { n: +nl[1], text: nl[0], allow: u => names.includes(String(u.name || '').toUpperCase()) }; }
    const un = /transport capacity of (\d+) ([A-Za-z' \-]+?) units?\b/i.exec(t);   // Night Scythe / Night Shroud: 1 unidad NECRONS INFANTRY
    if (un) { const g = un[2].trim().toUpperCase().split(/\s+/); return { n: +un[1], text: un[0], slots: () => 1, allow: u => { const kws = (u.keywords || []).map(k => String(k).toUpperCase()); return g.every(w => kws.some(k => k === w || k.split(' ').includes(w))); } }; } }
  if (/^ORCA DROPSHIP$/i.test(d.name) && /transport capacity of 48/i.test(t)) {   // 48 T'au Empire Infantry; hasta 6 modelos BATTLESUIT que ocupan tantos huecos como sus Wounds; no Kroot ni Vespid Stingwings
    const bsN = x => (x.keywords || []).includes('BATTLESUIT') ? (x.models || []).filter(y => !y.destroyed).length : 0;
    return { n: 48, extra: (emb, u) => emb.reduce((s, x) => s + bsN(x), 0) + bsN(u) <= 6, text: 'transport capacity of 48 T’au Empire Infantry models (+ up to 6 Battlesuit models)', slots: u => (u.models || []).filter(x => !x.destroyed).reduce((s, x) => s + ((u.keywords || []).includes('BATTLESUIT') ? (x.prof.W || 1) : 1), 0),
      allow: u => { const k = (u.keywords || []).map(z => String(z).toUpperCase()); return !k.includes('KROOT') && !k.includes('VESPID STINGWINGS') && (k.includes('BATTLESUIT') || (k.includes('INFANTRY') && k.some(z => /T.?AU EMPIRE/.test(z)))); } }; }
  if (/^ORION ASSAULT DROPSHIP$/i.test(d.name) && /transport capacity of 12/i.test(t)) {   // 12 ADEPTUS CUSTODES INFANTRY, o 1 Dreadnought Contemptor (capacidad reducida a 6 mientras lo lleva)
    const DR = /^(VENERABLE CONTEMPTOR DREADNOUGHT|CONTEMPTOR-ACHILLUS DREADNOUGHT|CONTEMPTOR GALATUS-DREADNOUGHT)$/i;
    return { n: 12, extra: (emb, u) => !DR.test(String(u.name || '')) || !emb.some(x => DR.test(String(x.name || ''))), text: 'transport capacity of 12 ADEPTUS CUSTODES INFANTRY models (or 1 Contemptor Dreadnought and 6)', slots: u => DR.test(String(u.name || '')) ? 6 : (u.models || []).filter(x => !x.destroyed).length,
      allow: u => { const k = (u.keywords || []).map(z => String(z).toUpperCase()); return DR.test(String(u.name || '')) || (k.includes('INFANTRY') && k.some(z => z === 'ADEPTUS CUSTODES' || z.split(' ').includes('CUSTODES'))); } }; }
  const m = /transport capacity of (\d+) ([A-Z][A-Za-z' \-,]*?) models?\b/.exec(t); if (!m) return null;
  const n = +m[1]; const groups = m[2].split(/\s+or\s+/i).map(g => g.trim().toUpperCase().split(/[\s,]+/).filter(Boolean));
  const exc = /transport capacity of \d+ [A-Za-z' \-,]*? models? \(excluding ([A-Za-z' \-,]+?) models?\)/.exec(t);   // Chaos Land Raider: (excluding OBLITERATOR and JUMP PACK models)
  const ex0 = exc ? [exc[1]] : null;
  const ex = /cannot transport ([A-Z][A-Z \-,']*?(?: or [A-Z\- ']+?)?) models?\b/.exec(t); const excl = (ex ? ex[1].split(/,| or /).map(s => s.trim()).filter(Boolean) : []).concat(ex0 ? ex0[0].split(/,| or | and /).map(s => s.trim()).filter(Boolean) : []);
  const has = (kws, phrase) => phrase.split(' ').every(w => kws.some(k => k === phrase || k.split(' ').includes(w)));
  const weights = []; const wre = /(?:each|and each) ([^.]*?) models? takes? (?:up )?the space of (\d+) models?/gi; let wm;
  while ((wm = wre.exec(t))) weights.push({ kws: wm[1].split(/,| or | and /i).map(s => s.trim().toUpperCase()).filter(Boolean), n: +wm[2] });
  const slots = u => (u.models || []).filter(x => !x.destroyed && x.onBattlefield !== undefined ? !x.destroyed : !x.destroyed).reduce((s, x) => { const ks = [...(x.keywords || []), ...(u.keywords || []), String(x.label || '')].map(k => String(k).toUpperCase()); const w = weights.find(g => g.kws.some(k => ks.some(q => q === k || q.split(' ').includes(k) || k.split(' ').every(z => ks.includes(z) || q.split(' ').includes(z))))); return s + (w ? w.n : 1); }, 0);
  const yn = /cannot transport YNNARI models \(excluding ([^)]*?) models?\)/i.exec(t), ynEx = yn ? yn[1].split(/\/|,| or | and /i).map(z => z.trim().toUpperCase().replace(/^THE /, '')).filter(Boolean) : null;   // Wave Serpent (v1.7): no YNNARI salvo ASURYANI/YVRAINE/THE VISARCH
  const base = u => { const kws = (u.keywords || []).map(k => String(k).toUpperCase().replace(/[’‘]/g, "'")); if (ynEx && kws.includes('YNNARI') && !ynEx.some(e => kws.includes(e) || String(u.name || '').toUpperCase().includes(e))) return false; return groups.some(g => g.every(w => kws.some(k => k === w || k.split(' ').includes(w)))) && !excl.some(e => has(kws, e)); };
  const tacExc = /^RAZORBACK\|ADEPTUS ASTARTES$/.test(ovKey);   // «(excluding TACTICUS CHARACTER models that began the battle attached to a non-TACTICUS unit)»
  const allow = tacExc ? (u => { if (base(u)) return true; const bg = (u.components || []).find(z => z.role === 'bodyguard'); const ld = (u.components || []).filter(z => z.role !== 'bodyguard'); return !!bg && !(bg.keywords || []).map(k => String(k).toUpperCase()).includes('TACTICUS') && ld.every(z => { const ks = (z.keywords || []).map(k => String(k).toUpperCase()); return !ks.includes('TACTICUS') || ks.includes('CHARACTER'); }) && base({ ...u, keywords: bg.keywords }); }) : base;
  return { n, text: m[0], slots, weights, allow };
}
// opts: {owner, count, profileIndex, x,y}
// Habilidades núcleo (24) listadas en la ficha (rules.core): se traducen a los ganchos que usa el motor (palabras clave / campos del modelo).
function applyCoreAbilities(unit, d) {
  const core = ((d.rules && d.rules.core) || []).map(c => String(c).trim().replace(/\.$/, '')); let m;
  const kwAll = k => unit.models.forEach(x => { if (!x.keywords.includes(k)) x.keywords.push(k); });
  for (const c of core) {
    if ((m = /^deadly demise\s+(.+)$/i.exec(c))) {   // «Deadly Demise D6+3 (Szarekh model only)»: solo los modelos con ese perfil
      const mo = /^(.+?)\s*\((.+?)\s+models?\s+only\)\s*$/i.exec(m[1]), raw = (mo ? mo[1] : m[1]).trim(), who = mo ? mo[2].trim().toUpperCase() : null;
      const v = /^\d+$/.test(raw) ? +raw : raw.toUpperCase().replace(/\s+/g, ''); unit.models.forEach(x => { if (!who || String(x.label || '').toUpperCase() === who) x.deadlyDemise = v; }); }
    else if ((m = /^feel no pain\s+(\d)\+?/i.exec(c))) unit.models.forEach(x => { x.fnp = +m[1]; });
    else if ((m = /^scouts\s+(\d+)/i.exec(c))) unit.models.forEach(x => { x.scouts = +m[1]; });
    else if (/^stealth$/i.test(c)) kwAll('STEALTH');
    else if ((m = /^lone operative(?:\s+(\d+))?/i.exec(c))) { kwAll('LONE OPERATIVE'); unit.loneRange = m[1] ? +m[1] : 12; }
    else if (/^deep strike$/i.test(c)) kwAll('DEEP STRIKE');
    else if (/^infiltrators$/i.test(c)) unit.models.forEach(x => { x.mods.infiltrators = true; });
    else if (/^fights first$/i.test(c)) kwAll('FIGHTS FIRST');
    else if (/^hover$/i.test(c)) kwAll('HOVER');
    else if ((m = /^firing deck\s+(\d+)/i.exec(c))) unit.firingDeckX = +m[1];
  }
}

function makeUnit(db, name, opts = {}) {
  const d = typeof name === 'string' ? findSheet(db, name) : name;
  if (!d) throw new Error('Ficha no encontrada: ' + name);
  const keywords = [...d.keywords, ...d.faction_keywords].flatMap(k => String(k).split(',')).map(k => k.trim().toUpperCase()).filter(Boolean);   // «Terminator, Deathwing» son DOS palabras clave (115 fichas las traían sin separar)
  const prof0 = d.profiles;
  const mkProf = p => ({ M: num(p.M), T: num(p.T), Sv: num(p.Sv), InSv: num(d.invuln), W: num(p.W), Ld: num(p.Ld), OC: p.OC === '-' ? null : num(p.OC) });
  const plan = compPlan(d); const total = opts.count ?? plan.min;
  const compNames = compNamesFor(plan, total);
  const loads = assignLoadouts(d.equipped, compNames);
  const models = [];
  for (let i = 0; i < total; i++) {
    const sg = s => String(s || '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\bmen\b/g, 'man').replace(/ies\b/g, 'y').replace(/(\w{3,})[sz]\b/g, '$1').replace(/\s+/g, ' ').trim();
    const cn = sg(compNames[i]); let mi = prof0.length > 1 ? prof0.findIndex(q => q && q.name && cn.includes(sg(q.name))) : -1;
    if (mi < 0 && prof0.length === 2 && i > 0 && compNames[i] !== undefined && !prof0.slice(1).some(q => q && q.name && sg(compNames[0]).includes(sg(q.name)))) mi = sg(compNames[0]).includes(sg(prof0[0].name)) ? 1 : -1;   // línea sin perfil propio: va con la tropa, no con el líder   // el perfil sale del nombre del modelo de la composición
    const p = prof0[Math.min(opts.profileIndex ?? (mi >= 0 ? mi : (i === 0 ? 0 : (prof0.length > 1 && i < prof0.length ? i : 0))), prof0.length - 1)];
    const bd = baseDims(((d.bases || [])[0]) || null);
    const allW = [...d.ranged.map(w => weaponOf(w, false)), ...d.melee.map(w => weaponOf(w, true))];
    const pick = allW.filter(w => { const list = loads[i] || []; const wn = w.name.toLowerCase().replace(/-\s+/g, '-'); return !list.length || list.includes(wbase(w.name)) || list.includes(wn) || list.some(x => wfuzzy(x, wbase(w.name))); });   // si el equipo no casa con ningún arma (OCR), el modelo conserva todas
    models.push(mkModel({ prof: mkProf(p), keywords: [], weapons: (pick.length ? pick : allW), r: bd.r ?? 1, len: bd.len, hullPending: !!bd.hull || bd.r == null, label: p.name || d.name }));
    { const kwm = d.kw_models || {}, ks = Object.keys(kwm); if (ks.length) { const lab = sg((compNames[i] || '') + ' ' + (p.name || '')); const key = ks.find(k => lab.includes(sg(k)) && sg(k)); if (key) models[models.length - 1].keywords = kwm[key].map(k => k.toUpperCase()); } }
    models[models.length - 1].compName = compNames[i] || null;   // nombre de línea de la composición (p. ej. «Ancient»)
  }
  const unit = mkUnit({ owner: opts.owner ?? 0, name: d.name, models, keywords, points: d.points, sheet: d });
  if (opts.gear) { const gl = [].concat(opts.gear); unit.models.forEach((m, i) => { if (gl[i]) m.gear = String(gl[i]).toLowerCase(); }); }   // equipo opcional por modelo (p. ej. Achilles Ridgerunners: spotter / survey augur sustituyen al flare launcher)
  applyCoreAbilities(unit, d);                                                       // 24.xx habilidades núcleo de la ficha → ganchos del motor
  const cap = parseCapacity(d); if (cap && !unit.capacity) unit.capacity = cap;   // capacidad de transporte a partir del texto de la ficha
  return unit;
}

// Coste 11e: tramos por orden de unidad (1.ª a 2.ª, 3.ª+...) y por tamaño. nth: 1 = primera unidad con esa ficha en el ejército.
function unitCost(d, count, nth = 1) {
  if (!d) return 0; const tiers = (d.costs || []).filter(c => !/^WARGEAR OPTIONS/i.test(c.tier));
  if (!tiers.length) return d.points || 0;
  const ord = t => { const x = String(t).replace(/^.*\|\s*/, '').toUpperCase(); let m;
    if ((m = /(\d+)(?:ST|ND|RD|TH) TO (\d+)(?:ST|ND|RD|TH)/.exec(x))) return [+m[1], +m[2]];
    if ((m = /(\d+)(?:ST|ND|RD|TH)\+/.exec(x))) return [+m[1], Infinity];
    if ((m = /(\d+)(?:ST|ND|RD|TH) UNIT\b/.exec(x))) return [+m[1], +m[1]];
    return [1, Infinity]; };
  let tier = tiers.find(c => { const [a, b] = ord(c.tier); return nth >= a && nth <= b; }) || tiers[tiers.length - 1];
  const sz = tier.sizes.map(([t, p]) => [+((/(\d+)/.exec(t) || [])[1] || 0), p]).sort((a, b) => a[0] - b[0]);
  if (!sz.length) return d.points || 0; const c = count ?? sz[0][0];
  const hit = sz.find(([n]) => n >= c) || sz[sz.length - 1]; return hit[1];
}
module.exports = { unitCost, parseCapacity, sizeRange, loadDB, findSheet, makeUnit, weaponOf, baseDims };
