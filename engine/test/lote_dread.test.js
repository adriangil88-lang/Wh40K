// Chaos Knights: Harbingers of Dread + Paragons of Terror (Traitoris Lance)
const R = require('../roster'), { Game, U } = require('../index'), db = R.loadDB();
const ok = (c, m) => { if (!c) throw new Error(m); };
const mk = (o, n, x, y) => { const u = R.makeUnit(db, n, { owner: o }); u.location = 'battlefield'; U.alive(u).forEach((m, i) => { m.x = x + (i % 5) * 1.3; m.y = y; m.onBattlefield = true; }); return u; };
(async () => { try {
  const kn = mk(0, 'KNIGHT DESPOILER', 10, 10), near = mk(1, 'INTERCESSOR SQUAD', 18, 10), far = mk(1, 'INTERCESSOR SQUAD', 40, 30);
  const g = new Game({ units: [kn, near, far], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 4, stratagems: [] }); g.notify = async () => {};
  g.players[0].detachment = 'Traitoris Lance'; const asked = [];
  g.ask = async (k, p, pl, f) => { if (k === 'chooseAbilityOption') { asked.push(pl.ability); return /Paragons/.test(pl.ability) ? 'Doom' : 'Despair'; } return f(); };
  require('../armyrules').install(g);
  const ld0 = U.alive(near)[0].prof.Ld;
  await g.trigger('startOfBattle'); g.round = 1; await g.trigger('startOfRound', 1);
  const d = g.players[0].dread;
  ok(d.has('Deathly Terror') && d.has('Despair') && d.has('Doom'), 'activas: ' + [...d]);
  ok(asked.length === 2, 'popup de elección + Paragons');
  ok(U.alive(near)[0].prof.Ld === ld0 + 2, 'Ld empeorado en 2 (Deathly Terror + Despair): ' + ld0 + ' → ' + U.alive(near)[0].prof.Ld);
  ok(U.alive(far)[0].prof.Ld === ld0, 'unidad lejana sin efecto');
  g.round = 2; await g.trigger('startOfRound', 2); ok(asked.length === 2, 'ronda 2: sin elección');
  g.round = 3; await g.trigger('startOfRound', 3); ok(asked.length === 3, 'ronda 3: elección');
  console.log('lote_dread OK');
} catch (e) { console.error('FALLA', e.message); process.exit(1); } })();
// Pterrorshades: ventana tras un Battle-shock fallado
(async () => { try {
  const C = require('../strat_catalog'), S = require('../stratagems_11e.json'), { strat } = require('../index');
  const c = S.find(s => s.name === 'Pterrorshades' && s.detachment === 'Traitoris Lance'); const def = C.toDef(c);
  ok(def.windows.includes('battleshock.failed'), 'ventana battleshock.failed: ' + def.windows);
  const kn = mk(0, 'KNIGHT DESPOILER', 10, 10), foe = mk(1, 'INTERCESSOR SQUAD', 18, 10), far = mk(1, 'INTERCESSOR SQUAD', 50, 10); const offered = [];
  const g = new Game({ units: [kn, foe, far], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 4, stratagems: [...strat.core, def], notify: async () => {}, ask: async (k, p, pl, d) => { if (k === 'useStratagem') offered.push({ p, w: pl.window, t: pl.options.map(o => o.name) }); return d(); } });
  require('../armyrules').install(g); g.players[0].cp = 3; g.phase = 'command'; g.active = 1; g.turn = 1;
  await g.trigger('battleShockFailed', foe);
  ok(offered.some(o => o.p === 0 && o.w === 'battleshock.failed' && o.t.includes('PTERRORSHADES') || o.t.some(n => /pterrorshades/i.test(n))), 'se ofrece Pterrorshades al jugador del Knight: ' + JSON.stringify(offered));
  console.log('pterrorshades window OK');
} catch (e) { console.error('FALLA', e.message); process.exit(1); } })();
