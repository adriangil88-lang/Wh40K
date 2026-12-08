// Lote MX: mecánica real de Aspect Shrine Token (pool), Psychic Guidance de unidad y Soul Bridge
const assert = require('assert'); const { Game, U } = require('../index'); const R = require('../roster'), E = require('../effects');
(async () => { const db = R.loadDB();
  const mk = (o, n, c, x) => { const u = R.makeUnit(db, n, { owner: o, count: c }); u.location = 'battlefield'; U.alive(u).forEach((m, i) => { m.x = x + (i % 5) * 1.3; m.y = 20 + Math.floor(i / 5) * 1.3; }); return u; };
  const da = mk(0, 'DIRE AVENGERS', 10, 10), wb = mk(0, 'WRAITHBLADES', 5, 30), en = mk(1, 'INTERCESSOR SQUAD', 5, 50);
  const g = new Game({ units: [da, wb, en], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 3, stratagems: [] });
  g.askFn = async (k, p, pl, d) => d(); require('../unitabil').install(g); g.phase = 'command'; await g.trigger('startOfBattle');
  const sc = (g.sixChangers || []).find(c => c.unit === da); assert(sc, 'Aspect Shrine Token registrado'); assert.strictEqual(sc.pool.n, 2, '10 modelos → 2 fichas');
  assert.strictEqual(da.flags.shrinePool.n, 2);
  // Psychic Guidance (unidad): sin PSYKER cerca no hay bonificador
  const guid = () => (g.activeEffects || []).some(e => e.target === wb && e.stratagem === 'Psychic Guidance' && !e.ended);
  await g.trigger('endOfCommand', 0); assert(!guid(), 'sin PSYKER no hay bonificador');
  const eff = { ctx: null, stratagem: 'Soul Bridge', player: 0, target: wb, round: 1, turn: 1, phase: 'command', ops: [{ k: 'sb.on' }], duration: 'nextCommand', undo: [] };
  (g.activeEffects ||= []).push(eff); E.applyOps(g, eff); assert(guid(), 'Soul Bridge: Psychic Guidance activo');
  eff.undo.slice().reverse().forEach(f => f()); assert(!guid(), 'al expirar se retira');
  console.log('lote_aeldari_mech OK'); })().catch(e => { console.error(e); process.exit(1); });
