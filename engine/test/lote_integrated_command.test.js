// Auxiliary Cadre · Integrated Command Structure (v1.7): prey-marked a ≤24"; Localised Stealth Projectors a ≤9" y PATHFINDER TEAM
const R = require('../roster'), { Game, U } = require('../index'), D = require('../detrules'), db = R.loadDB();
const mk = (o, n, x, y) => { const u = R.makeUnit(db, n, { owner: o }); u.location = 'battlefield'; U.alive(u).forEach((m, i) => { m.x = x + (i % 5) * 1.3; m.y = y; m.onBattlefield = true; }); return u; };
const ok = (c, m) => { if (!c) throw new Error(m); };
(async () => { try {
  const kr = mk(0, 'KROOT CARNIVORES', 10, 10), pf = mk(0, 'PATHFINDER TEAM', 18, 10), mid = mk(1, 'INTERCESSOR SQUAD', 30, 10), far = mk(1, 'INTERCESSOR SQUAD', 50, 10);
  const g = new Game({ units: [kr, pf, mid, far], scenario: { areas: [], objectives: [], board: { w: 70, h: 44 } }, seed: 3, stratagems: [] }); g.notify = async () => {}; g.players[0].detachment = 'Auxiliary Cadre';
  let offered = null; g.ask = async (k, p, pl, d) => { if (k === 'selectEnemyUnit') { offered = pl.units; return pl.units[0]; } return d(); };
  D.install(g); await g.trigger('startOfBattle'); g.phase = 'shooting'; await g.trigger('startOfShooting', 0);
  ok(offered && offered.includes(mid) && !offered.includes(far), 'prey-marked: enemigas a ≤24" (20" sí, 40" no)');
  ok((g.activeEffects || []).some(e => e.target === mid && /prey/.test(e.stratagem) && e.ops.some(o => o.k === 'unit.detection' && o.n === 3)), '+3" de detección');
  await g.trigger('unitSelectedToShoot', kr, 0); ok((g.activeEffects || []).some(e => e.target === kr && /Localised/.test(e.stratagem)), 'PATHFINDER TEAM a 8" (≤9"): los ataques no impiden estar hidden');
  console.log('integrated_command ok');
} catch (e) { console.error(e); process.exit(1); } })();
