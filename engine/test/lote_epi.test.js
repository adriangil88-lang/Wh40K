// Enemy Position Identified (v1.7) en Abhuman Auxiliaries (COMMISSAR/RATLINGS) y Bridgehead Strike (TEMPESTUS COMMAND SQUAD)
const R = require('../roster'), { Game, U } = require('../index'), D = require('../detrules'), db = R.loadDB();
const mk = (o, n, x, y) => { const u = R.makeUnit(db, n, { owner: o }); u.location = 'battlefield'; U.alive(u).forEach((m, i) => { m.x = x + (i % 5) * 1.3; m.y = y; m.onBattlefield = true; }); return u; };
const ok = (c, m) => { if (!c) throw new Error(m); };
const names = db.units ? db.units.map(u => u.name) : require('../units_db.json').map(u => u.name);
const pick = re => names.find(n => re.test(n));
(async () => { try {
  for (const [det, re] of [['Abhuman Auxiliaries', /^RATLINGS$/], ['Bridgehead Strike', /TEMPESTUS COMMAND SQUAD/]]) {
    const nm = pick(re); ok(nm, 'unidad ' + det); const s = mk(0, nm, 10, 10), am = mk(0, 'CADIAN SHOCK TROOPS', 12, 14), near = mk(1, 'INTERCESSOR SQUAD', 24, 10), far = mk(1, 'INTERCESSOR SQUAD', 45, 10);
    const g = new Game({ units: [s, am, near, far], scenario: { areas: [], objectives: [], board: { w: 70, h: 44 } }, seed: 3, stratagems: [] }); g.notify = async () => {}; g.players[0].detachment = det; let offered = null;
    g.ask = async (k, p, pl, d) => { if (k === 'selectEnemyUnit') { offered = pl.units; return near; } return d(); };
    D.install(g); await g.trigger('startOfBattle'); g.phase = 'shooting'; await g.trigger('startOfShooting', 0);
    ok(offered && offered.includes(near) && !offered.includes(far), det + ': solo enemigas a ≤18"');
    ok((near._icf || []).some(f => f(am)) && !(far._icf || []).some(f => f(am)), det + ': IGNORES COVER para ASTRA MILITARUM vs la elegida');
    await g.trigger('endOfPhase'); ok(!(near._icf || []).some(f => f(am)), det + ': termina con la fase'); }
  console.log('epi ok');
} catch (e) { console.error(e); process.exit(1); } })();
