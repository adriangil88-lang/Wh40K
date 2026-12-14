// Annihilate the Unworthy (v1.7): KNIGHT TYRANT, objetivo por debajo de fuerza inicial → +1 a impactar
const R = require('../roster'), { Game, U } = require('../index'), E = require('../effects'), db = R.loadDB();
const mk = (o, n, x, y) => { const u = R.makeUnit(db, n, { owner: o }); u.location = 'battlefield'; U.alive(u).forEach((m, i) => { m.x = x + (i % 5) * 1.3; m.y = y + Math.floor(i / 5) * 1.3; m.onBattlefield = true; }); return u; };
const ok = (c, m) => { if (!c) throw new Error(m); };
(async () => { try {
  const tn = 'KNIGHT TYRANT';
  const k = mk(0, tn, 10, 10), t = mk(1, 'INTERCESSOR SQUAD', 20, 10), full = mk(1, 'INTERCESSOR SQUAD', 30, 10);
  ok(U.unitKeywords(k).has('KNIGHT TYRANT'), 'KNIGHT TYRANT');
  const g = new Game({ units: [k, t, full], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 3, stratagems: [] }); g.notify = async () => {}; g.players[0].detachment = 'Bastions of Tyranny';
  g.askFn = async (kk, p, pl, d) => d(); require('../detrules').install(g); await g.trigger('startOfBattle');
  U.alive(t).slice(0, 2).forEach(m => { m.destroyed = true; m.wounds = 0; });
  const a = { S: 4, AP: 0, D: 1, skill: 3 }, b = { S: 4, AP: 0, D: 1, skill: 3 }, c = { S: 4, AP: 0, D: 1, skill: 3 };
  E.modifyAttack(g, k, t, { name: 'x', abilities: [] }, a, false, k.models[0]); E.modifyAttack(g, k, full, { name: 'x', abilities: [] }, b, false, k.models[0]);
  ok(a.hitMod === 1, 'a +1 vs unidad bajo fuerza inicial: ' + a.hitMod); ok(!b.hitMod, 'sin bonus vs unidad completa');
  t.battleShocked = true; U.alive(t).forEach(m => { m.destroyed = false; }); // ya no por debajo de fuerza inicial
  console.log('annihilate ok');
} catch (e) { console.error(e); process.exit(1); } })();
