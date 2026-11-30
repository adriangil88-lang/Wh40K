const assert = require('assert'); const { Game } = require('../index'); const R = require('../roster');
(async () => {
  const db = R.loadDB();
  const ec = n => R.makeUnit(db, n, { owner: 0 });
  const fulg = ec('FULGRIM'), kak = ec('LORD KAKOPHONIST'), en = R.makeUnit(db, 'INTERCESSOR SQUAD', { owner: 1, count: 5 });
  for (const u of [fulg, kak, en]) u.location = 'battlefield';
  const g = new Game({ units: [fulg, kak, en], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 5, stratagems: [] });
  g.players[0].detachment = 'Internal Rivalries'; g.players[0].warlordUnit = fulg; g.notify = async () => {};
  require('../detrules').install(g);
  await g.trigger('startOfRound'); g.round = 1;
  assert.strictEqual(g.players[0].favoured, null, 'aún no (round != 1 en el test)');
  g.round = 1; await g.trigger('startOfRound');
  assert.strictEqual(g.players[0].favoured, fulg);
  // kakophonist destruye una unidad enemiga: pasa a ser Favoured tras terminar sus ataques
  g.curAttacker = kak; g.turn = 1; await g.trigger('unitDestroyed', en);
  assert.strictEqual(g.players[0].favoured, fulg, 'aún no: faltan terminar los ataques');
  await g.trigger('unitAttacksDone', kak);
  assert.strictEqual(g.players[0].favoured, kak);
  assert(g.isFavoured(kak) && !g.isFavoured(fulg));
  console.log('internalrivalries OK');
})().catch(e => { console.error(e); process.exit(1); });
