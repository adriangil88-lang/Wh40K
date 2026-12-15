// Phobos Shadow Force — Shadow Masters (v1.7): «Or:» tras disparar, movimiento normal de hasta D6" y sin carga ese turno
const assert = require('assert'); const { Game, U } = require('../index'); const R = require('../roster');
(async () => { const db = R.loadDB(); const mk = (n, o, c, x) => { const u = R.makeUnit(db, n, { owner: o, count: c }); u.location = 'battlefield'; U.alive(u).forEach((m, i) => { m.x = x + (i % 5) * 1.3; m.y = 20 + Math.floor(i / 5) * 1.3; m.onBattlefield = true; }); return u; };
  const run = async opt => { const a = mk('INFILTRATOR SQUAD', 0, 5, 10), b = mk('INTERCESSOR SQUAD', 1, 5, 45); const g = new Game({ units: [a, b], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 5, stratagems: [] });
    g.players[0].detachment = 'Phobos Shadow Force'; g.notify = async () => {}; g.askFn = async (k, p, pl, d) => k === 'chooseAbilityOption' && /Shadow Masters/.test(pl.ability) ? pl.options[opt] : d();
    require('../detrules').install(g); await g.trigger('startOfBattle'); let moved = null; g.runMove = async (u, p, t, o) => { moved = o.maxFor(); }; await g.trigger('unitSelectedToShoot', a, 0); const hid = !!a.flags.keepHidden; await g.trigger('afterShooting', a, 'shoot'); return { g, a, moved, hid }; };
  let r = await run(2); assert(r.moved >= 1 && r.moved <= 6, 'movimiento D6'); assert(r.g.tf(r.a).noCharge, 'sin carga'); assert(!r.hid, 'no hidden a la vez');
  r = await run(1); assert(r.moved === null && r.hid, 'opción hidden'); r = await run(0); assert(r.moved === null && !r.hid, 'ninguna');
  console.log('shadow masters ok'); })().catch(e => { console.error(e); process.exit(1); });
