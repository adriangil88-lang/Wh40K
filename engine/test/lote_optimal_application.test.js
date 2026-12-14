// Hearthfyre Arsenal · Optimal Application (v1.7)
const R = require('../roster'), { Game, U } = require('../index'), E = require('../effects'), D = require('../detrules'), db = R.loadDB();
const mk = (o, n, x, y) => { const u = R.makeUnit(db, n, { owner: o }); u.location = 'battlefield'; U.alive(u).forEach((m, i) => { m.x = x + (i % 5) * 1.3; m.y = y; m.onBattlefield = true; }); return u; };
const ok = (c, m) => { if (!c) throw new Error(m); };
(async () => { try {
  const ev = mk(0, 'ARKANYST EVALUATOR', 10, 10), hk = mk(0, 'HEARTHKYN WARRIORS', 14, 10), en = mk(1, 'INTERCESSOR SQUAD', 30, 10);
  ok(U.unitKeywords(hk).has('LEAGUES OF VOTANN'), 'Hearthkyn son LEAGUES OF VOTANN');
  const objs = [{ x: 30, y: 30, controller: 0 }, { x: 40, y: 30, controller: 0 }, { x: 20, y: 30, controller: 1 }];
  const g = new Game({ units: [ev, hk, en], scenario: { areas: [], objectives: objs, board: { w: 60, h: 44 } }, seed: 3, stratagems: [] }); g.notify = async () => {}; g.players[0].detachment = 'Hearthfyre Arsenal'; let yp = true; g.ask = async (k, p, pl, d) => k === 'useYpReroll' ? yp : d();
  D.install(g); await g.trigger('startOfBattle');
  const rr = u => { const a = { S: 4, AP: 0, D: 1, skill: 3 }; E.modifyAttack(g, u, en, { name: 'x', abilities: [] }, a, false, u.models[0]); return a.rrHit; };
  ok(rr(ev), 'ARKANYST EVALUATOR repite impactos de 1 siempre (sin YP)'); ok(!rr(hk), 'LEAGUES OF VOTANN sin gastar YP: no');
  g.players[0].res = { YP: 0 }; g.updateObjectives = () => {}; await g.trigger('endOfCommand', 0); ok(g.players[0].res.YP === 2, 'gana 1 YP por cada objetivo que controlas (2): ' + g.players[0].res.YP);
  await g.trigger('unitSelectedToShoot', hk, 0); ok(g.players[0].res.YP === 1 && rr(hk), 'LEAGUES OF VOTANN gasta 1 YP y repite impactos de 1');
  console.log('optimal_application ok');
} catch (e) { console.error(e); process.exit(1); } })();
