const assert = require('assert'); const { Game } = require('../index'); const R = require('../roster'); const S = require('../strat');
(async () => {
  const db = R.loadDB(); const a = R.makeUnit(db, 'INTERCESSOR SQUAD', { owner: 0, count: 5 }), b = R.makeUnit(db, 'INTERCESSOR SQUAD', { owner: 1, count: 5 });
  for (const u of [a, b]) u.location = 'battlefield';
  const g = new Game({ units: [a, b], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 3, stratagems: [] });
  g.players[0].detachment = 'Seer Council'; g.notify = async () => {}; g.askFn = async (k, p, pl, d) => d(); g.battleSize = 'STRIKE FORCE';
  require('../detrules').install(g); let i = 0; g.dice.d6 = () => (i++ % 6) + 1; g.round = 1; await g.trigger('startOfRound', 1);
  assert.strictEqual(g.players[0].fateDice.length, 6);
  const cp0 = g.players[0].cp; await S.use(g, 0, { name: 'Forewarned', cp: 1, apply: async () => true }, a, {});
  assert.strictEqual(g.players[0].cp, cp0, 'Forewarned gratis con dado 2'); assert.strictEqual(g.players[0].fateDice.length, 5);
  console.log('seer OK');
})().catch(e => { console.error(e); process.exit(1); });
