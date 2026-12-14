// Designation Force · Designated Targets (v1.7): Signal Flares a 24"; Enemy Position Identified: [IGNORES COVER] vs la unidad elegida (≤18")
const R = require('../roster'), { Game, U } = require('../index'), D = require('../detrules'), db = R.loadDB();
const mk = (o, n, x, y) => { const u = R.makeUnit(db, n, { owner: o }); u.location = 'battlefield'; U.alive(u).forEach((m, i) => { m.x = x + (i % 5) * 1.3; m.y = y; m.onBattlefield = true; }); return u; };
const ok = (c, m) => { if (!c) throw new Error(m); };
(async () => { try {
  const sc = mk(0, 'SCOUT SENTINELS', 10, 10), am = mk(0, 'CADIAN SHOCK TROOPS', 12, 14), near = mk(1, 'INTERCESSOR SQUAD', 24, 10), mid = mk(1, 'INTERCESSOR SQUAD', 32, 10);
  ok(U.unitKeywords(am).has('ASTRA MILITARUM'), 'Cadian son ASTRA MILITARUM');
  const g = new Game({ units: [sc, am, near, mid], scenario: { areas: [], objectives: [], board: { w: 70, h: 44 } }, seed: 3, stratagems: [] }); g.notify = async () => {}; g.players[0].detachment = 'Designation Force';
  const offers = []; g.ask = async (k, p, pl, d) => { if (k === 'selectEnemyUnit') { offers.push(pl.units.slice()); return pl.units.includes(near) ? near : pl.units[0]; } return d(); };
  D.install(g); await g.trigger('startOfBattle'); g.phase = 'shooting'; await g.trigger('startOfShooting', 0);
  ok(offers.length >= 1 && offers[0].includes(mid), 'Signal Flares: elegible a ~22" (≤24")');
  ok((near._icf || []).some(f => f(am)) && !(mid._icf || []).some(f => f(am)), 'Enemy Position Identified: IGNORES COVER solo contra la unidad elegida, para ASTRA MILITARUM');
  ok(!(near._icf || []).some(f => f(mk(1, 'INTERCESSOR SQUAD', 50, 40))), 'no para enemigos');
  await g.trigger('endOfPhase'); ok(!(near._icf || []).some(f => f(am)), 'termina con la fase');
  console.log('designated_targets ok');
} catch (e) { console.error(e); process.exit(1); } })();
