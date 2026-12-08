const assert = require('assert'); const { Game, U } = require('../index'); const R = require('../roster');
(async () => {
  const db = R.loadDB();
  const mk = (o, n, c, x) => { const u = R.makeUnit(db, n, { owner: o, count: c }); u.location = 'battlefield'; U.alive(u).forEach((m, i) => { m.x = x + (i % 5) * 1.3; m.y = 20 + Math.floor(i / 5) * 1.3; }); return u; };
  const dc = mk(0, 'DEATH COMPANY MARINES', 5, 10), a = mk(0, 'INTERCESSOR SQUAD', 5, 20), cap = mk(0, 'CAPTAIN', 1, 24), en = mk(1, 'INTERCESSOR SQUAD', 5, 40);
  const g = new Game({ units: [dc, a, cap, en], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 5, stratagems: [] });
  g.players[0].detachment = 'Wrath of the Doomed'; g.askFn = async (k, p, pl, d) => k === 'selectDoctrine' ? 'tactical' : d(); g.notify = async () => {};
  require('../armyrules').install(g); require('../detrules').install(g); await g.trigger('startOfBattle');
  assert.strictEqual(dc.flags.doctrineLock, 'assault'); assert((dc.flags.doctrines || []).includes('assault'), 'assault activa para Death Company');
  await g.trigger('startOfCommand', 0);
  assert.deepStrictEqual(dc.flags.doctrines.filter(d => d !== 'assault'), [], 'Death Company nunca tiene otra doctrina');
  assert(a.flags.doctrines && a.flags.doctrines.includes('tactical'), 'el resto del ejército sí recibe la doctrina elegida');
  console.log('doctrine_lock ok');
})().catch(e => { console.error(e); process.exit(1); });
