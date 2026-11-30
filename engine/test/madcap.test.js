const assert = require('assert'); const { Game } = require('../index'); const R = require('../roster'); const U = require('../unit');
(async () => {
  const db = R.loadDB();
  const mek = R.makeUnit(db, 'BIG MEK', { owner: 0, count: 1 }), en = R.makeUnit(db, 'INTERCESSOR SQUAD', { owner: 1, count: 5 });
  for (const u of [mek, en]) u.location = 'battlefield';
  const g = new Game({ units: [mek, en], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 5, stratagems: [] });
  g.players[0].detachment = 'Madcap Meks'; const notes = []; g.notify = async m => notes.push(m); g.askFn = async (k, p, pl, d) => d();
  require('../detrules').install(g); g.phase = 'shooting';
  for (const v of [1, 4, 5, 6]) { let first = true; g.dice.d6 = () => v; const T0 = en.models[0].prof.T, I0 = en.models[0].prof.InSv;
    await g.trigger('targetsSelected', mek, [en], { kind: 'normal' });
    if (v === 6) assert.strictEqual(en.models[0].prof.T, T0 - 1);
    if (v === 1) assert.strictEqual(en.models[0].prof.InSv, 4);
    await g.trigger('afterShooting', mek, 'normal'); assert.strictEqual(en.models[0].prof.T, T0); assert.strictEqual(en.models[0].prof.InSv, I0); }
  assert(notes.some(n => /Unpredictable Genius/.test(n)));
  console.log('madcap OK');
})().catch(e => { console.error(e); process.exit(1); });
