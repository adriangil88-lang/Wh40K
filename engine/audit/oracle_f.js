// Oráculo F — decisiones del jugador/IA (popups). Independiente del motor: comprueba, con payloads REALES de partidas IA vs IA, que
//  F-REG: toda decisión que el motor plantea (`.ask('kind'`) tiene popup (asks.js) o manejo propio en la UI, o está en la lista de excepciones documentada;
//  F-DESC: el descriptor del popup tiene título, opciones con etiqueta legible (nada de «[object Object]»/«undefined») y no está vacío si es obligatorio;
//  F-ANS: la respuesta de la IA es un valor válido para el popup (una de las opciones / subconjunto / número en rango / booleano).
// Uso: node audit/oracle_f.js <partidas> <semilla>
const fs = require('fs'), path = require('path');
const W = require('../index'), R = require('../roster'), N = require('../net'), { AI } = require('../ai'), A = require('../asks');
const D = require('../../app/www/data/board_layouts.json'), db = R.loadDB();
const GAMES = +process.argv[2] || 4, SEED0 = +process.argv[3] || 1, ROUNDS = +process.env.ROUNDS || 3, LIMIT = +process.env.PTS || 600;
const VIOL = new Map(); let cur = 0; const KINDS = new Map();
const viol = (id, msg) => { const e = VIOL.get(id) || { n: 0, ex: [] }; e.n++; if (e.ex.length < 4) e.ex.push(`g${cur}: ${msg}`); VIOL.set(id, e); };
const rng0 = s => () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
const FACS = ['space-marines', 'adeptus-custodes', 'chaos-space-marines', 'death-guard', 'thousand-sons', 'world-eaters', 'necrons', 'orks', 'tyranids', 'aeldari', 'astra-militarum', 'tau-empire', 'adepta-sororitas', 'drukhari', 'genestealer-cults', 'leagues-of-votann'];
const FNAME = { 'tau-empire': 'T’au Empire' };
const title = s => FNAME[s] || s.split('-').map(w => w[0].toUpperCase() + w.slice(1)).join(' ');
function army(slug, rng) {
  const pool = db.filter(u => u.slug === slug && !u.legends && u.points && !(u.keywords || []).some(k => /^(aircraft|fortification)$/i.test(k)));
  const out = []; let pts = 0, tries = 0; const seen = {};
  while (pts < LIMIT * 0.85 && tries++ < 400 && pool.length) {
    const u = pool[Math.floor(rng() * pool.length)]; if (!u || u.role === 'LEADER' || (seen[u.name] || 0) >= 2) continue;
    let sz, c; try { sz = R.sizeRange(u); c = R.unitCost(u, sz.min, (seen[u.name] || 0) + 1); } catch (e) { continue; }
    if (!c || pts + c > LIMIT) continue; seen[u.name] = (seen[u.name] || 0) + 1; pts += c; out.push({ name: u.name, count: sz.min });
  }
  return { list: out };
}
const dets11 = N.detachmentList('11e');
// --- F-REG: estático
{
  const kinds = new Set(); for (const f of fs.readdirSync(path.join(__dirname, '..')).filter(f => /\.js$/.test(f))) for (const m of fs.readFileSync(path.join(__dirname, '..', f), 'utf8').matchAll(/\.ask\('([A-Za-z0-9_]+)'/g)) kinds.add(m[1]);
  const ui = fs.readFileSync(path.join(__dirname, '../../app/www/ui.js'), 'utf8');
  // excepciones documentadas: colocación sobre el tablero que gestiona otra capa o sin llamada en el motor actual
  const EXC = new Set(['selectWeapon']);
  const miss = [...kinds].filter(k => !A.ASKS[k] && !ui.includes("'" + k + "'") && !EXC.has(k));
  if (miss.length) viol('F-REG', `decisiones sin popup ni manejo en la UI: ${miss.join(', ')}`);
  console.log(`Oráculo F: ${kinds.size} tipos de decisión (${kinds.size - miss.length} con popup/manejo, ${EXC.size} excepciones documentadas)`);
}

// --- F-SYN: payloads sintéticos con la forma exacta de cada llamada (cubre decisiones raras que las partidas no alcanzan)
{
  const u = { name: 'UNIDAD X', models: [{ destroyed: false }, { destroyed: false }] }, m = { name: 'Modelo A', prof: { W: 2, name: 'Modelo A' }, wounds: 1, destroyed: false };
  const grp = { char: false, models: [m] }, grp2 = { char: true, models: [Object.assign({}, m)] }, w = { name: 'Espada', D: 2 };
  const P = {
    allocationOrder: { groups: [grp, grp2], orders: [[grp, grp2]], attacks: [] }, chooseAbilityInstance: { weapon: w, name: 'MELTA', options: ['MELTA 2', 'MELTA 4'] },
    commandReroll: { kind: 'hit', rolls: [2, 5], unit: u }, commandRerollCharge: { unit: u, rolls: [1, 2] }, cqOrOther: { model: m, cq: [w], other: [w] },
    desperatePact: { unit: u, reason: 'x' }, doubleCrossWound: { wounds: [w], drukhari: u, reason: 'Shield' }, epicChallengeModel: { models: [m] }, explodingHorrors: { unit: u, max: 3, ability: 'X' },
    explosivesModel: { models: [m] }, failSafeChoice: { model: m }, fallbackMode: { unit: u, modes: ['ordered', 'desperate'] }, firingDeckModels: { models: [m], max: 2 }, selectModelSubset: { models: [m], reason: 'x' }, formlessHorror: { unit: u, ability: 'X' },
    giveInRedThirst: { unit: u, reason: 'x' }, heroicMode: { unit: u, modes: ['leap', 'fray'] }, lethalHits: { attack: w }, passFight: { units: [u] }, pickAbilityOption: { unit: u, ability: 'X', options: ['a', 'b'] },
    pickMomentShackle: { unit: u, ability: 'X', options: ['no', 'axe', 'inv'] }, pickThermals: { unit: u, ability: 'X', options: ['no', '6', '12'] }, pledgeNumber: { max: 3, reason: 'x' }, precisionGroup: { groups: [grp, grp2] },
    psychicIgnore: { weapon: w }, rerollAdvance: { unit: u, roll: 2 }, rerollCharge: { unit: u, rolls: [1, 2] }, selectAbility: { options: ['a', 'b'], reason: 'x' }, selectDisembarkMode: { unit: u, options: ['assault', 'rapid'] },
    selectEmbarkedUnit: { transport: u, options: [u], reason: 'x' }, selectFightType: { unit: u, types: ['melee', 'ranged'] }, selectMeleeWeapon: { model: m, options: [w] }, selectModelToDestroy: { unit: u, options: [m], reason: 'x' },
    selectOwnModel: { unit: u, models: [m], reason: 'x' }, selectSnapTarget: { unit: u, options: [u] }, selectTransport: { unit: u, options: [u], reason: 'x' }, selectUnitsToReserves: { options: [u], max: 1, reason: 'x' },
    spendResource: { name: 'PAIN', max: 3, stratagem: 'X' }, tacticalPossible: { unit: u }, takeToSkies: { unit: u }, upgradeStratagem: { stratagem: 'X', extraCP: 1, text: 't' },
  };
  for (const [k, pl] of Object.entries(P)) {
    if (!A.ASKS[k]) { viol('F-SYN', `${k}: sin entrada en asks.js`); continue; }
    const d = A.describe(k, pl);
    if (!d.title || /undefined|\[object|NaN/.test(d.title)) viol('F-SYN', `${k}: título «${d.title}»`);
    for (const o of d.options) if (!o.label || /undefined|\[object Object\]|NaN/.test(o.label)) { viol('F-SYN', `${k}: etiqueta «${o.label}»`); break; }
    if (['one', 'many'].includes(d.type) && !d.optional && !d.options.length) viol('F-SYN', `${k}: sin opciones`);
  }
}
const okVal = (d, v, optional) => {
  if (d.type === 'yesno') return typeof v === 'boolean';
  if (d.type === 'one') return (v === null && (d.optional || optional)) || d.options.some(o => o.value === v || (Array.isArray(v) && Array.isArray(o.value) && v.length === o.value.length && v.every((x, i) => x === o.value[i])));
  if (d.type === 'many') return Array.isArray(v) && v.every(x => d.options.some(o => o.value === x));
  return true;
};
async function oneGame(seed) {
  const rng = rng0(seed * 104729 + 7), slugs = [FACS[Math.floor(rng() * FACS.length)], FACS[Math.floor(rng() * FACS.length)]];
  const arm = slugs.map(s => army(s, rng)); if (arm.some(a => a.list.length < 2)) return;
  const dsel = slugs.map(s => { const c = dets11.filter(d => d.faction === title(s)); return c.length ? [c[Math.floor(rng() * c.length)]] : []; });
  const lay = Object.keys(D)[(seed * 3) % Object.keys(D).length];
  const init = N.makeInit({ lists: arm.map(a => a.list), layout: lay, seed, first: (seed >> 1) % 2, maxRounds: ROUNDS, dets: dsel, edition: '11e' });
  const ais = [new AI(0, {}, { rng }), new AI(1, {}, { rng })];
  const g = N.createGame(init, { W, db, D, ask: null, notify: null }); const hs = ais.map(a => a.handler(g));
  g.askFn = async (k, p, pl, d) => {
    const v = await hs[p](k, p, pl, d); KINDS.set(k, (KINDS.get(k) || 0) + 1);
    const reg = A.ASKS[k];
    if (reg) {
      let desc; try { desc = A.describe(k, pl); } catch (e) { viol('F-DESC', `${k}: describe lanza ${e.message}`); return v; }
      if (!desc.title || typeof desc.title !== 'string' || /undefined|\[object/.test(desc.title)) viol('F-DESC', `${k}: título inválido «${desc.title}»`);
      for (const o of desc.options) if (!o.label || /undefined|\[object Object\]/.test(o.label)) { viol('F-DESC', `${k}: etiqueta ilegible «${o.label}»`); break; }
      if ((desc.type === 'one' || desc.type === 'many') && !desc.optional && !desc.options.length) viol('F-DESC', `${k}: popup obligatorio sin opciones`);
      if (v !== undefined && !okVal(desc, v, reg.optional)) viol('F-ANS', `${k}: respuesta de la IA fuera de las opciones (${Array.isArray(v) ? 'lista(' + v.length + ')' : typeof v === 'object' && v ? (v.name || Object.keys(v).join(',')) : v})`);
    }
    return v;
  };
  g.showTables = false; g.pointsLimit = [LIMIT, LIMIT]; ais.forEach(a => a.startBattle && a.startBattle(g));
  await g.setupBattle(0); await g.playBattle();
}
(async () => {
  for (let i = 0; i < GAMES; i++) { cur = SEED0 + i; try { await oneGame(cur); } catch (e) { viol('F-CRASH', e.stack.split('\n').filter(l => /at /.test(l)).slice(0, 4).join(' | ')); } }
  const reg = [...KINDS].filter(([k]) => A.ASKS[k]).length;
  console.log(`  ${KINDS.size} tipos de decisión vistos en partidas (${reg} con popup)`);
  if (!VIOL.size) { console.log('  OK (decisiones)'); return; }
  for (const [id, e] of VIOL) console.log(`  ${id}: ${e.n} violaciones, p. ej.: ${e.ex.join(' || ')}`);
  process.exitCode = 1;
})();
