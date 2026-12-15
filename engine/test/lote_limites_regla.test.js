// Límites exactos del reglamento 11e que ninguna auditoría fijaba (hallados con pruebas de mutación, tools/mutation_run.py)
const assert = require('assert'); const U = require('../unit'); const R = require('../roster'), { Game } = require('../index');
const P = { M: 6, T: 4, Sv: 3, InSv: null, W: 2, Ld: 6, OC: 2 };
const mk = (n, o = {}) => U.mkUnit({ models: Array.from({ length: n }, (_, i) => U.mkModel({ prof: { ...P, ...o }, x: i * 1.5, y: 0 })) });
// Apéndice: «at half-strength» y «below half-strength» son estados excluyentes
let u = mk(10); u.models.slice(0, 5).forEach(m => m.destroyed = true); assert(U.strengthState(u).atHalf && !U.strengthState(u).belowHalf, '5 de 10 = media fuerza, no por debajo');
u = mk(1, { W: 10 }); u.models[0].wounds = 5; assert(U.strengthState(u).atHalf && !U.strengthState(u).belowHalf, 'VEHICLE con 5 de 10 W = media fuerza, no por debajo');
u = mk(6); u.models.slice(0, 3).forEach(m => m.destroyed = true); assert(U.strengthState(u).atHalf && !U.strengthState(u).belowHalf, 'unidad adjunta SS 6 con 3 vivos');
// 03.03 Coherencia: 2" horizontales (entre bases; bases de radio 0,5) con al menos otro modelo, 9" con todos los demás
const line = (n, step) => { const c = mk(n); c.models.forEach((m, i) => { m.x = i * step; m.y = 0; }); return c; };
assert(U.inCoherency(line(2, 3)), 'huecos de 2" entre bases = coherente');
assert(!U.inCoherency(line(2, 3.5)), 'hueco de 2,5" entre bases = no coherente');
assert(U.inCoherency(line(4, 3)), '4 modelos en fila (8" entre bordes extremos) = coherente');
assert(!U.inCoherency(line(5, 3)), '5 modelos en fila: los extremos quedan a 11" > 9" = no coherente');
// 21.02 Surge move: no elegible en battle-shock
(async () => {
  const db = R.loadDB(), a = R.makeUnit(db, 'BATTLE SISTERS SQUAD', { owner: 0 }), e = R.makeUnit(db, 'BATTLE SISTERS SQUAD', { owner: 1 });
  const g = new Game({ units: [a, e], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 3, stratagems: [] }); g.notify = async () => {}; g.ask = async (k, p, pl, d) => d();
  const place = (x, y, un) => { un.location = 'battlefield'; un.models.forEach((m, i) => { m.x = x + (i % 5) * 1.2; m.y = y + Math.floor(i / 5) * 1.2; m.onBattlefield = true; }); };
  place(10, 10, a); place(22, 10, e); g.phase = 'movement'; g.active = 0;
  let ran = 0; g.runMove = async () => { ran++; return true; };
  a.battleShocked = true; assert.strictEqual(await g.surgeMove(a, 0, 6), false, 'battle-shocked no puede hacer surge move'); assert.strictEqual(ran, 0, 'sin movimiento');
  a.battleShocked = false; assert.strictEqual(await g.surgeMove(a, 0, 6), true, 'control: sin battle-shock sí hace surge move'); assert.strictEqual(ran, 1);
  console.log('lote_limites_regla ok');
})().catch(err => { console.error(err.stack); process.exit(1); });
