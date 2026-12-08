// Shield Of Honour: -1 a impactar/herir a los ataques de un modelo enganchado que no apunta TODOS a la unidad protegida
const R = require('../roster'), { Game, U } = require('../index'), E = require('../effects'), db = R.loadDB();
const ok = (c, m) => { if (!c) throw new Error(m); };
const mk = (o, n, x, y) => { const u = R.makeUnit(db, n, { owner: o }); u.location = 'battlefield'; U.alive(u).forEach((m, i) => { m.x = x + (i % 5) * 1.3; m.y = y + Math.floor(i / 5) * 1.3; m.onBattlefield = true; }); return u; };
(async () => { try {
  const P = mk(0, 'CUSTODIAN GUARD', 10, 10), other = mk(0, 'CUSTODIAN GUARD', 10, 12.6), en = mk(1, 'INTERCESSOR SQUAD', 11.4, 11.3);
  const g = new Game({ units: [P, other, en], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 3, stratagems: [] }); g.notify = async () => {};
  g.round = 1; g.turn = 1; g.phase = 'fight'; g.active = 1;
  const eff = { ops: [{ k: 'unit.shieldAll' }], target: P, player: 0, stratagem: 'Shield Of Honour', undo: [], duration: 'phase', turn: 1, round: 1, phase: 'fight' }; E.applyOps(g, eff);
  ok(P.flags.shieldAll === '1:1:fight', 'flag en la unidad protegida');
  let seen = null; g.resolveEntries = async (u, entries) => { seen = entries; };
  g.ask = async (k, p, pl, f) => k === 'selectMeleeTargets' ? [{ unit: pl.options.includes(other) ? other : pl.options[0] }] : f();
  await g.fight(en, 1);
  ok(seen && seen.length && seen.every(e => !e.targets.every(t => t.unit === P) ? e.shieldPen : true), 'los ataques a otra unidad quedan penalizados');
  ok(seen.some(e => e.shieldPen), 'hay al menos un ataque penalizado');
  g.ask = async (k, p, pl, f) => k === 'selectMeleeTargets' ? [{ unit: P }] : f(); seen = null; await g.fight(en, 1);
  ok(seen && seen.every(e => !e.shieldPen), 'si todos apuntan a la unidad protegida, sin penalización');
  console.log('lote_shield_honour OK');
} catch (e) { console.error('FALLA', e.message); process.exit(1); } })();
