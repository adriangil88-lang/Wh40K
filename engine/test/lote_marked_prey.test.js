// Houndpack Lance · Marked Prey (v1.7)
const R = require('../roster'), { Game, U } = require('../index'), E = require('../effects'), D = require('../detrules'), db = R.loadDB();
const mk = (o, n, x, y) => { const u = R.makeUnit(db, n, { owner: o }); u.location = 'battlefield'; U.alive(u).forEach((m, i) => { m.x = x + (i % 5) * 1.3; m.y = y + Math.floor(i / 5) * 1.3; m.onBattlefield = true; }); return u; };
const ok = (c, m) => { if (!c) throw new Error(m); };
(async () => { try {
  const wd = mk(0, 'INTERCESSOR SQUAD', 10, 10); wd.keywords = [...(wd.keywords || []), 'WAR DOG']; U.alive(wd).forEach(m => { m.keywords = [...(m.keywords || []), 'WAR DOG']; });
  const prey = mk(1, 'INTERCESSOR SQUAD', 20, 10), other = mk(1, 'INTERCESSOR SQUAD', 30, 10);
  const g = new Game({ units: [wd, prey, other], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 3, stratagems: [] }); g.notify = async () => {}; g.players[0].detachment = 'Houndpack Lance';
  let modes = [];
  g.ask = async (k, p, pl, d) => { if (k === 'selectEnemyUnit') return pl.units[0]; if (k === 'selectAbilityMode') { modes.push(pl.reason); return 1; } return d(); };
  D.install(g); await g.trigger('startOfBattle'); g.phase = 'command'; await g.trigger('startOfCommand', 0);
  g.phase = 'shooting'; await g.trigger('unitSelectedToShoot', wd, 0);
  ok(modes.length === 1 && modes[0] === 'Marked Prey', 'elige Lethal/Sustained al ser elegida para atacar');
  const a = { S: 4, AP: 0, D: 1, skill: 3 }, b = { S: 4, AP: 0, D: 1, skill: 3 };
  E.modifyAttack(g, wd, prey, { name: 'x', abilities: [] }, a, true, wd.models[0]); E.modifyAttack(g, wd, other, { name: 'x', abilities: [] }, b, true, wd.models[0]);
  const has = (x, n) => JSON.stringify(x).toUpperCase().includes(n);
  ok(has(a, 'SUSTAINED') && !has(a, 'LETHAL'), 'Sustained Hits 1 contra la presa: ' + JSON.stringify(a)); ok(!has(b, 'SUSTAINED') && !has(b, 'LETHAL'), 'nada contra otra unidad: ' + JSON.stringify(b));
  await g.trigger('endOfTurn'); await g.trigger('unitSelectedToShoot', wd, 0); ok(modes.length === 1, 'tras el turno ya no hay presa');
  console.log('marked_prey ok');
} catch (e) { console.error(e); process.exit(1); } })();
