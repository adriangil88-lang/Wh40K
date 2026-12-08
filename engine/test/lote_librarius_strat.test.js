const R = require('../roster'), { Game, U } = require('../index'), E = require('../effects'), db = R.loadDB(), C = require('../strat_catalog'), assert = require('assert');
const cat = require('../stratagems_11e.json').filter(s => s.detachment === 'Librarius Conclave');
(async () => {
  assert.deepStrictEqual(cat.map(s => s.name).sort(), ['Armour Of Contempt', 'Assail', 'Fiery Shield', 'Iron Arm', 'Prescient Precision', 'Sensory Assault'], '6 estratagemas');
  const mk = (o, n, x, y) => { const u = R.makeUnit(db, n, { owner: o }); u.location = 'battlefield'; U.alive(u).forEach((m, i) => { m.x = x + (i % 5) * 1.3; m.y = y + Math.floor(i / 5) * 1.3; m.onBattlefield = true; }); return u; };
  const lib = mk(0, 'LIBRARIAN', 10, 10), sq = mk(0, 'INTERCESSOR SQUAD', 14, 10), en = mk(1, 'INTERCESSOR SQUAD', 20, 10);
  U.alive(lib).forEach(m => { if (!m.keywords.includes('PSYKER')) m.keywords.push('PSYKER'); }); if (!lib.keywords.includes('PSYKER')) lib.keywords.push('PSYKER');
  const g = new Game({ units: [lib, sq, en], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 3, stratagems: [] }); g.notify = async () => {}; g.flushDestroyed = async () => {};
  const D = {}; for (const c of cat) D[c.name.toUpperCase()] = C.toDef(c, 'ADEPTUS ASTARTES');
  const T = require('../terrain'); const orig = T.visible; T.visible = () => true;
  g.askFn = async (k, p, pl, d) => d();
  // Prescient Precision (+Divination)
  g.librarius = { 0: 'Divination Discipline' }; await D['PRESCIENT PRECISION'].apply(g, 0, lib, {}, {});
  const ab = E.grantedAbilities(g, lib, false, U.alive(lib)[0], {}, en).map(a => a.name); assert(ab.includes('LETHAL HITS') && ab.includes('IGNORES COVER'), 'Prescient: Lethal Hits + Ignores Cover con Divination');
  // Iron Arm: +2 con Biomancy, +1 sin
  g.librarius = { 0: 'Biomancy Discipline' }; await D['IRON ARM'].apply(g, 0, sq, {}, {}); let ops = g.activeEffects.filter(e => e.target === sq && e.stratagem === 'IRON ARM').flatMap(e => e.ops); assert(ops.some(o => o.stat === 's' && o.n === 2), 'Iron Arm +2 (Biomancy)');
  g.librarius = { 0: 'Pyromancy Discipline' }; await D['IRON ARM'].apply(g, 0, sq, {}, {}); assert(g.activeEffects.filter(e => e.target === sq && e.stratagem === 'IRON ARM').flatMap(e => e.ops).some(o => o.stat === 's' && o.n === 1), 'Iron Arm +1');
  // Fiery Shield + Pyromancy: HAZARDOUS del atacante
  await D['FIERY SHIELD'].apply(g, 0, sq, { attacker: en }, {}); assert(en.flags.hazardMelee, 'Fiery Shield: HAZARDOUS con Pyromancy'); assert(g.activeEffects.some(e => e.target === sq && e.stratagem === 'FIERY SHIELD' && e.ops.some(o => o.stat === 'to hit' && o.n === -1)), 'Fiery Shield −1 a impactar');
  // Assail: seis D6 (+1 Telekinesis); 4+ = herida mortal
  g.librarius = { 0: 'Telekinesis Discipline' }; let seq = [3, 3, 4, 1, 6, 2]; g.dice.d6 = () => seq.shift(); const w0 = U.alive(en).reduce((a, m) => a + m.wounds, 0); const nm = require('../attack'); let mwn = 0; const o2 = nm.mortalWoundsA; nm.mortalWoundsA = async (c, u, n) => { mwn = n; }; await D['ASSAIL'].apply(g, 0, lib, {}, {}); nm.mortalWoundsA = o2; assert.strictEqual(mwn, 4, 'Assail: 3,3,4,1,6,2 (+1) → 4 con 4+ (3→4,3→4,4→5,6→7)');
  // Sensory Assault + Telepathy: pinned y battle-shock
  g.librarius = { 0: 'Telepathy Discipline' }; let bs = null; const bo = E.bsTest; E.bsTest = async (gg, v, l, m) => { bs = m; }; await D['SENSORY ASSAULT'].apply(g, 0, lib, {}, {}); E.bsTest = bo; assert.strictEqual(bs, -1, 'Sensory Assault: battle-shock −1 con Telepathy'); assert(g.activeEffects.some(e => e.target === en && e.stratagem === 'SENSORY ASSAULT' && e.ops.some(o => o.k === 'unit.moveBonus' && o.n === -2)), 'pinned: −2 M');
  T.visible = orig;
  console.log('lote_librarius_strat ok');
})().catch(e => { console.error(e); process.exit(1); });
