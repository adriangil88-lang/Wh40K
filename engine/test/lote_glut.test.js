// Glut Of Souls: la herida se recupera tras resolver todos los ataques de la unidad
const assert = require('assert'), R = require('../roster'), { Game, U } = require('../index'), E = require('../effects'), db = R.loadDB();
(async () => { try {
  const mk = (o, n, x, y) => { const u = R.makeUnit(db, n, { owner: o }); u.location = 'battlefield'; U.alive(u).forEach((m, i) => { m.x = x + (i % 5) * 1.3; m.y = y + Math.floor(i / 5) * 1.3; m.onBattlefield = true; }); return u; };
  const me = mk(0, 'INTERCESSOR SQUAD', 10, 10), foe = mk(1, 'INTERCESSOR SQUAD', 20, 10);
  const g = new Game({ units: [me, foe], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 3, stratagems: [] }); g.notify = async () => {}; g.ask = async (k, p, pl, d) => d();
  me.models[0].wounds = 1; me.flags.contractInv = g.round + ':' + g.turn + ':' + g.phase; g.dice.d6 = () => 5;
  const eff = { ops: [{ k: 'unit.killHeal', need: 5, cap: 6, contract: true }], target: me, player: 0, stratagem: 'Glut Of Souls', undo: [], duration: 'phase', turn: g.turn }; (g.activeEffects ||= []).push(eff); E.applyOps(g, eff);
  const dead = foe.models[0]; dead.killedByAtk = { attackerUnit: me }; dead.destroyed = true;
  await g.trigger('modelDestroyed', dead); assert.strictEqual(me.models[0].wounds, 1, 'todavía no se cura: faltan ataques por resolver');
  await g.trigger('unitAttacksDone', me); assert.strictEqual(me.models[0].wounds, 2, 'recupera 1 herida al terminar todos sus ataques');
  eff.undo.slice().forEach(f => f()); assert.strictEqual((g.hooks.modelDestroyed || []).length, 0, 'se retira el hook al caducar');
  console.log('glut OK');
} catch (e) { console.error('FALLA', e.stack || e.message); process.exit(1); } })();
