const assert = require('assert'); const { Game, U } = require('../index'); const R = require('../roster');
(async () => {
  const db = R.loadDB();
  const mk = (o, n, c, x, y) => { const u = R.makeUnit(db, n, { owner: o, count: c }); u.location = 'battlefield'; U.alive(u).forEach((m, i) => { m.x = x + (i % 5) * 1.3; m.y = y + Math.floor(i / 5) * 1.3; }); return u; };
  const cv = mk(0, 'CAANOK VAR', 1, 10, 20), a = mk(0, 'INTERCESSOR SQUAD', 5, 12, 22), e1 = mk(1, 'INTERCESSOR SQUAD', 5, 24, 20), e2 = mk(1, 'INTERCESSOR SQUAD', 5, 26, 24);
  const g = new Game({ units: [cv, a, e1, e2], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 4, stratagems: [] }); const msgs = []; g.notify = async m => { msgs.push(m); };
  require('../armyrules').install(g); const D = require('../detrules'); D.RULES[D.norm('Hammer of Avernii')].install(g, 0);
  g.askFn = async (k, p, pl, d) => k === 'selectEnemyUnit' ? e2 : k === 'useUnitAbility' ? true : d();
  g.oathTarget = { 0: e1 }; g.round = 1;
  await g.trigger('startOfBattle');
  U.alive(e1).forEach(m => { m.wounds = 0; m.dead = true; });
  await g.trigger('unitDestroyed', e1);
  assert.strictEqual(g.oathTarget[0], e2, 'Recalculating: nuevo objetivo de Oath of Moment');
  g.oathTarget[0] = e1; await g.trigger('unitDestroyed', e1); assert.strictEqual(g.oathTarget[0], e1, 'solo una vez por ronda');
  console.log('hammer_avernii ok');
})().catch(e => { console.error(e); process.exit(1); });
