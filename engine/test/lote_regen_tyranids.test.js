// Regenerate / devolver modelos (Tyranids): Rapacious Hunger, Reclaim Biomass, Endless Swarm, Replenishing Swarms
const R = require('../roster'), { Game, U } = require('../index'), E = require('../effects'), db = R.loadDB();
const ok = (c, m) => { if (!c) throw new Error(m); };
const mk = (o, n, x, y) => { const u = R.makeUnit(db, n, { owner: o }); u.location = 'battlefield'; U.alive(u).forEach((m, i) => { m.x = x + (i % 5) * 1.3; m.y = y + Math.floor(i / 5) * 1.3; m.onBattlefield = true; }); return u; };
(async () => { try {
  const ty = mk(0, 'HORMAGAUNTS', 10, 10), en = mk(1, 'INTERCESSOR SQUAD', 40, 30);
  const g = new Game({ units: [ty, en], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 3, stratagems: [] }); g.notify = async () => {}; g.ask = async (k, p, pl, f) => f();
  const total = () => U.alive(ty).length;
  const n0 = total();
  // destruir 4 modelos
  let k = 0; for (const m of ty.models) { if (k++ < 4) { m.destroyed = true; m.wounds = 0; m.onBattlefield = false; } }
  ok(total() === n0 - 4, 'bajas aplicadas');
  const back = await E.returnDead(g, 0, ty, 3);
  ok(back === 3 && total() === n0 - 1, 'devuelve 3 modelos (devueltos ' + back + ', vivos ' + total() + ')');
  const back2 = await E.returnDead(g, 0, ty, 5);
  ok(back2 === 1 && total() === n0, 'solo queda 1 por devolver (' + back2 + ')');
  // curar: un modelo herido recupera heridas sin superar su máximo
  const m0 = U.alive(ty)[0]; m0.prof = { ...m0.prof, W: 3 }; m0.wounds = 1;
  const healed = await E.regenHeal(g, 0, ty, 5);
  ok(healed === 2 && m0.wounds === 3, 'cura limitada al máximo (' + healed + '/' + m0.wounds + ')');
  // Regenerate: sin heridos ni muertos no hace nada
  await E.regenerate(g, 0, ty); ok(total() === n0, 'regenerate sin objetivos no cambia nada');
  console.log('lote_regen_tyranids OK');
} catch (e) { console.error('FALLA', e.message); process.exit(1); } })();
