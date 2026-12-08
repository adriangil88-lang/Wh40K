const assert = require('assert'); const { Game, U } = require('../index'); const R = require('../roster');
(async () => {
  const db = R.loadDB();
  const mk = (o, n, c, x, y) => { const u = R.makeUnit(db, n, { owner: o, count: c }); u.location = 'battlefield'; U.alive(u).forEach((m, i) => { m.x = x + (i % 5) * 1.3; m.y = y + Math.floor(i / 5) * 1.3; }); return u; };
  const tz = mk(0, 'TZAANGORS', 5, 10, 20), en = mk(1, 'INTERCESSOR SQUAD', 5, 20, 20);
  const g = new Game({ units: [tz, en], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 4, stratagems: [] }); const msgs = []; g.notify = async m => { msgs.push(m); };
  require('../armyrules').install(g); const D = require('../detrules'); const r = D.RULES[D.norm('Warpmeld Pact')]; r.install(g, 0);
  let asked = 0; g.askFn = async (k, p, pl, d) => { if (k === 'useUnitAbility' && /Warpmeld/.test(pl.ability)) { asked++; return true; } return d(); };
  await g.trigger('startOfBattle');
  assert(U.unitKeywords(tz).has('BATTLELINE'), 'TZAANGORS con BATTLELINE');
  g.turn = 1; g.phase = 'shooting';
  await g.trigger('unitSelectedToShoot', tz, 0);
  assert.strictEqual(asked, 1, 'popup de sacrificio ofensivo');
  await g.trigger('unitSelectedToShoot', tz, 0); assert.strictEqual(asked, 1, 'una sola vez por fase');
  const w0 = U.alive(tz).reduce((a, m) => a + m.wounds, 0);
  await g.trigger('endOfPhase', 'shooting', 0);
  assert(msgs.some(m => /Warpmeld Sacrifice: .* sufre \d heridas mortales/.test(m)), 'D3 heridas mortales al final de la fase');
  console.log('warpmeld ok');
})().catch(e => { console.error(e); process.exit(1); });
