// Genera app/www/data/detachment_meta.json: para cada destacamento, la(s) facción(es) de ejército que pueden usarlo y la restricción de capítulo.
// Fuente: facción del catálogo de estratagemas; cabecera de la carta (X — DETACHMENT); y, si falta, las palabras clave citadas en su texto (reglas, mejoras, estratagemas).
const fs = require('fs'), W = require('./index'), R = require('./roster'), db = R.loadDB();
const raw = require('./detachments_raw.json'), cat = require('./stratagems_11e.json'), DL = W.net.detachmentList();
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[‘’`´']/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const SM_CH = ['Space Wolves', 'Black Templars', 'Blood Angels', 'Dark Angels', 'Deathwatch'];
const SM_GEN = ['Ultramarines', 'Imperial Fists', 'Iron Hands', 'Raven Guard', 'Salamanders', 'White Scars'];   // capítulos sin suplemento: usan los destacamentos del Codex Space Marines
const DAEMON_GODS = ['Legiones Daemonica', 'Blood Legions', 'Plague Legions', 'Scintillating Legions', 'Legions Of Excess'];
// chips = facciones de ejército seleccionables
const chips = new Set(); db.forEach(d => { const fk = d.faction_keywords || []; if (!fk.length) return; if (fk[0] === 'Adeptus Astartes' && fk[1]) chips.add(fk[1]); else chips.add(fk[0]); });
['YNNARI', 'HARLEQUINS', 'Unaligned Forces'].forEach(c => chips.delete(c));
const chipList = [...chips];
const LABEL = {   // etiqueta de facción del destacamento -> chips que pueden usarlo
  'space marines': ['Adeptus Astartes', ...SM_CH, ...SM_GEN], 'chaos space marines': ['Heretic Astartes'], 'chaos daemons': DAEMON_GODS, 'aeldari': ['Asuryani'],
  'imperial agents': ['Agents Of The Imperium', 'Deathwatch'], 'tau empire': ['T’au Empire'], 'tau': ['T’au Empire'], 'emperors children': ['Emperor’s Children'], 'harlequins': ['Asuryani'], 'ynnari': ['Asuryani'] };
const chipsOfLabel = L => { const n = norm(L); if (LABEL[n]) return LABEL[n].filter(c => chipList.includes(c) || c === 'Adeptus Astartes'); return chipList.filter(c => norm(c) === n); };
const labels = ['SPACE MARINES', 'CHAOS SPACE MARINES', 'CHAOS DAEMONS', 'CHAOS KNIGHTS', 'IMPERIAL KNIGHTS', 'IMPERIAL AGENTS', 'ADEPTA SORORITAS', 'ADEPTUS CUSTODES', 'ADEPTUS MECHANICUS', 'ASTRA MILITARUM', 'DEATH GUARD', 'DRUKHARI', 'EMPEROR’S CHILDREN', 'GENESTEALER CULTS', 'GREY KNIGHTS', 'LEAGUES OF VOTANN', 'NECRONS', 'ORKS', 'THOUSAND SONS', 'TYRANIDS', 'WORLD EATERS', 'AELDARI', 'TAU EMPIRE', 'T’AU EMPIRE'];
const rawBy = new Map(raw.map(r => [norm(r.name), r]));
// palabras clave y nombres -> chips propietarios (para deducir la facción cuando la carta no la dice)
const own = new Map(); const addOwn = (k, c) => { k = String(k).toUpperCase(); if (!own.has(k)) own.set(k, new Map()); own.get(k).set(c, (own.get(k).get(c) || 0) + 1); };
db.forEach(d => { const fk = d.faction_keywords || []; const c = fk[0] === 'Adeptus Astartes' && fk[1] ? fk[1] : fk[0]; if (!chips.has(c)) return; (d.keywords || []).forEach(k => addOwn(k, c)); addOwn(d.name, c); });
const textOf = (name, faction) => { let t = ''; cat.forEach(c => { if (c.detachment === name && (!faction || c.faction === faction)) t += ' ' + [c.target, c.effect, c.when, c.restrictions].filter(Boolean).join(' '); }); const r = rawBy.get(norm(name)); if (r) t += ' ' + (r.rule || '') + ' ' + (r.enh_raw || '') + ' ' + (r.header || ''); return t; };
const vote = t => { const sc = new Map(); for (const m of t.matchAll(/\[([A-Za-z\-’' ,\/]+)\]/g)) for (const part of m[1].split(/ \/ |, /)) { const o = own.get(part.trim().toUpperCase()); if (!o || o.size > 3) continue; for (const [c, n] of o) sc.set(c, (sc.get(c) || 0) + n / o.size); } return [...sc.entries()].sort((a, b) => b[1] - a[1]); };
// capítulo: nombres de destacamento de capítulo conocidos (suplementos) + deducción por palabras clave exclusivas de un capítulo en su texto
const CHAPTER = { 'Space Wolves': ['Saga of the Great Wolf', 'Saga of the Hunter', 'Saga of the Bold', 'Saga of the Beastslayer', 'Champions of Fenris', 'Veterans of the Fang', 'Legends of Saga and Song'],
  'Black Templars': ['Wrathful Procession', 'Companions of Vehemence', 'Godhammer Assault Force', 'Vindication Task Force', 'Fist of the God-Emperor', 'Marshals Household', 'Righteous Crusaders'],
  'Blood Angels': ['Liberator Assault Group', 'The Lost Brethren', 'Rage-cursed Onslaught', 'Angelic Inheritors', 'The Angelic Host', 'Encarmine Speartip', 'Wrath of the Doomed'],
  'Dark Angels': ['Inner Circle Task Force', 'Unforgiven Task Force', 'Company of Hunters', 'Lions Blade Task Force', 'Wrath of the Rock'], 'Deathwatch': ['Black Spear Task Force'] };
const chapOf = n => { for (const [c, L] of Object.entries(CHAPTER)) if (L.some(x => norm(x) === norm(n))) return c; return null; };
const out = [];
for (const d of DL) {
  const r = rawBy.get(norm(d.detachment)); let label = d.faction, how = 'catálogo';
  if (!label && r) { const h = String(r.header || '').toUpperCase(); const f = labels.filter(l => h.includes(l)).sort((a, b) => b.length - a.length)[0]; if (f) { label = f; how = 'cabecera'; } }
  let cs = label ? chipsOfLabel(label) : [];
  if (!cs.length) { const v = vote(textOf(d.detachment, d.faction)); if (v.length) { cs = [v[0][0]]; how = 'palabras clave'; } }
  const chapter = chapOf(d.detachment); if (chapter) cs = cs.filter(c => c === chapter || (chapter === 'Deathwatch' && c === 'Agents Of The Imperium'));
  out.push({ detachment: d.detachment, faction: d.faction || label || '', chips: cs, chapter, how: cs.length ? how : 'sin determinar' });
}
fs.writeFileSync(process.argv[2] || '../app/www/data/detachment_meta.json', JSON.stringify(out));
const sd = out.filter(o => !o.chips.length); console.log('detachments', out.length, 'sin determinar', sd.length, sd.map(o => o.detachment).join(' | '));
const byHow = {}; out.forEach(o => byHow[o.how] = (byHow[o.how] || 0) + 1); console.log(byHow);
