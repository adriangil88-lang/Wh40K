const assert = require('assert'); const { Game, U } = require('../index'); const R = require('../roster');
(async () => {
  const db = R.loadDB();
  const run = async (det, units, ed = '10e') => {
    const mk = (o, n, c, x) => { const u = R.makeUnit(db, n, { owner: o, count: c }); u.location = 'battlefield'; U.alive(u).forEach((m, i) => { m.x = x + (i % 5) * 1.3; m.y = 20 + Math.floor(i / 5) * 1.3; }); return u; };
    const a = mk(0, 'INTERCESSOR SQUAD', 5, 10), cap = mk(0, 'CAPTAIN', 1, 14), en = mk(1, 'INTERCESSOR SQUAD', 5, 40);
    const g = new Game({ units: [a, cap, en], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 5, stratagems: [] });
    g.edition = ed; g.players[0].detachment = det; const offered = [];
    g.askFn = async (k, p, pl, d) => { if (k === 'selectDoctrine') { offered.push(pl.options.slice()); return 'tactical'; } return d(); };
    g.notify = async () => {}; require('../armyrules').install(g); await g.trigger('startOfBattle');
    await g.trigger('startOfCommand', 0); await g.trigger('startOfCommand', 0); await g.trigger('startOfCommand', 0);
    return offered;
  };
  const base = await run('Gladius Task Force'); // Gladius: una doctrina una vez más
  const none = await run('Firestorm Assault Force');
  assert(none.length >= 1 && !none[1] || !none[1].includes('tactical'), 'sin extra: tactical no se repite');
  assert(base[1] && base[1].includes('tactical'), 'Gladius: tactical puede repetirse una vez más');
  assert(!base[2] || !base[2].includes('tactical'), 'Gladius: solo una vez adicional');
  const tb = await run('Tactical Brethren'); assert(tb[1] && tb[1].includes('tactical'), 'Tactical Brethren');
  const ab = await run('Assault Brethren'); assert(!ab[1] || !ab[1].includes('tactical'), 'Assault Brethren no da tactical extra');
  const sp = await run('Spearpoint Task Force'); assert(sp[1] && sp[1].includes('tactical'), 'Spearpoint (10e): tactical una vez más');
  { const s11 = await run('Spearpoint Task Force', undefined, '11e'); assert(!(s11[1] && s11[1].includes('tactical')), 'Spearpoint (11e): sin doctrina adicional'); }
  const ff = await run('Forgefathers Seekers'); assert(!ff[1] || !ff[1].includes('tactical'), 'Forgefathers: solo devastator extra, no tactical');
  console.log('doctrine_extra ok');
})().catch(e => { console.error(e); process.exit(1); });
