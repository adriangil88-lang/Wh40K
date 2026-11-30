const assert = require('assert'); const { Game } = require('../index'); const R = require('../roster');
(async () => {
  const db = R.loadDB();
  const mine = R.makeUnit(db, 'INTERCESSOR SQUAD', { owner: 0, count: 5 }), en = R.makeUnit(db, 'INTERCESSOR SQUAD', { owner: 1, count: 5 });
  for (const u of [mine, en]) u.location = 'battlefield';
  for (const m of mine.models) { m.x = 5; m.y = 5; } for (const m of en.models) { m.x = 50; m.y = 30; }
  const g = new Game({ units: [mine, en], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 3, stratagems: [] });
  g.players[0].detachment = 'Siege Regiment'; const notes = []; g.notify = async m => notes.push(m); g.askFn = async (k, p, pl, d) => d();
  require('../detrules').install(g); g.dice.d6 = () => 6; g.round = 1;
  const M0 = en.models[0].prof.M;
  await g.trigger('startOfRound', 1);
  assert.strictEqual(en.models[0].prof.M, M0 - 2, 'shaken −2 Move');
  require('../effects').expire(g, 'round'); assert.strictEqual(en.models[0].prof.M, M0, 'se retira al final de la ronda');
  console.log('siege OK');
})().catch(e => { console.error(e); process.exit(1); });
