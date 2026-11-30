const assert = require('assert'); const { Game } = require('../index'); const R = require('../roster'); const E = require('../effects');
(async () => {
  const db = R.loadDB(); const names = (db.units || db).map ? null : null;
  const dk = R.makeUnit(db, 'KABALITE WARRIORS', { owner: 0, count: 5 }), gk = R.makeUnit(db, 'STRIKE SQUAD', { owner: 1, count: 5 });
  for (const u of [dk, gk]) u.location = 'battlefield';
  const g = new Game({ units: [dk, gk], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 3, stratagems: [] });
  g.players[0].detachment = 'Skysplinter Assault'; g.players[1].detachment = 'Banishers'; const notes = []; g.notify = async m => notes.push(m); g.askFn = async (k, p, pl, d) => d();
  require('../detrules').install(g);
  await g.trigger('unitDisembarked', dk, 0); assert(notes.some(n => /Rain Of Cruelty/.test(n)), 'Rain Of Cruelty avisa');
  assert((g.activeEffects || []).some(e => e.stratagem === 'Rain Of Cruelty'));
  g.dice.twoD6 = () => 12; await g.trigger('unitSelectedToFight', gk, 1); assert(notes.some(n => /Channelled Force: test de Liderazgo.*superado/.test(n)), 'Channelled Force supera');
  console.log('skysplinter/banishers OK');
})().catch(e => { console.error(e); process.exit(1); });
