const assert = require('assert'); const { Game } = require('../index'); const R = require('../roster'); const U = require('../unit');
(async () => {
  const db = R.loadDB();
  const w = R.makeUnit(db, 'WYCHES', { owner: 0, count: 5 }), en = R.makeUnit(db, 'INTERCESSOR SQUAD', { owner: 1, count: 5 });
  for (const u of [w, en]) u.location = 'battlefield';
  const g = new Game({ units: [w, en], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 3, stratagems: [] });
  g.players[0].detachment = 'Spectacle of Spite'; const notes = []; g.notify = async m => notes.push(m);
  g.askFn = async (k, p, pl, d) => k === 'chooseAbilityOption' ? 'Painbringer' : d();
  require('../detrules').install(g);
  const T0 = w.models[0].prof.T; await g.trigger('startOfCommand', 0);
  assert.strictEqual(w.models[0].prof.T, T0 + 1, 'Painbringer +1 T');
  const first = g.players[0].drugs.effs.slice(); assert(first.length >= 1);
  g.dice.d6 = () => 1;   // Aleatorio → Adrenalight (no se puede repetir Painbringer elegido)
  await g.trigger('startOfCommand', 0);
  assert(first.every(e => e.ended), 'las drogas anteriores terminan'); assert.strictEqual(w.models[0].prof.T, T0, 'Painbringer ya no está activa');
  console.log('spite OK', notes.length);
})().catch(e => { console.error(e); process.exit(1); });
