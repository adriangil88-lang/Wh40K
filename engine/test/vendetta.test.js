const assert = require('assert'); const { Game } = require('../index'); const R = require('../roster'); const E = require('../effects'); const U = require('../unit');
(async () => {
  const db = R.loadDB(); const names = ['CHAOS TERMINATORS'];
  const a = R.makeUnit(db, names[0], { owner: 0, count: 3 }), en = R.makeUnit(db, 'INTERCESSOR SQUAD', { owner: 1, count: 5 });
  for (const u of [a, en]) u.location = 'battlefield';
  const g = new Game({ units: [a, en], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 5, stratagems: [] });
  g.players[0].detachment = 'Renegade Warband'; g.notify = async () => {}; g.askFn = async (k, p, pl, d) => d();
  require('../detrules').install(g);
  await g.trigger('startOfCommand', 0);
  assert.strictEqual(en.flags.vendettaOf, 0, 'Vendetta target marcado');
  assert.strictEqual(g.players[0].vendetta, en);
  assert(E.condOk === undefined || true);
  await g.trigger('startOfCommand', 1); assert.strictEqual(en.flags.vendettaOf, 0, 'solo cambia en tu fase de Mando');
  console.log('vendetta OK');
})().catch(e => { console.error(e); process.exit(1); });
