const assert = require('assert'); const { AI } = require('../ai'); const W = require('../index'); const R = require('../roster'); const db = R.loadDB();
// 1) perfil del rival
const a = R.makeUnit(db, 'Battle Sisters Squad', { owner: 0, count: 10 }), b = R.makeUnit(db, 'Intercessor Squad', { owner: 1, count: 10 });
const g = { units: [a, b], mission: { vp: [10, 4] } }; const ai = new AI(0, {}, { eps: 0, rng: () => 0.5 }); const ctx = ai.startBattle(g); console.log('perfil', ctx); assert(/:(ranged|melee):/.test(ctx));
// 2) aprende: premiar 'A' siempre que se elige; tras varias partidas lo elige aunque el prior diga 'B'
const rnd = (() => { let s = 3; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
const ai2 = new AI(0, {}, { eps: 0.3, rng: rnd }); ai2.ctx = 'X:ranged:media';
for (let i = 0; i < 60; i++) { const o = ai2.pick('t', ['A', 'B'], x => x, x => (x === 'B' ? 0.1 : 0)); ai2.learn(o === 'A' ? 1 : -1); ai2.mem._meta = { games: i }; }
const ai3 = new AI(0, ai2.mem, { eps: 0, rng: () => 0.5, ctx: 'X:ranged:media' }); assert.strictEqual(ai3.pick('t', ['A', 'B'], x => x, x => (x === 'B' ? 0.1 : 0)), 'A');
// 3) adaptación por rival: contra otro perfil el tablero 'ctx' aprende lo contrario
const ai4 = new AI(0, JSON.parse(AI.serialize(ai2.mem)), { eps: 0.4, rng: rnd, ctx: 'Y:melee:horda' });
for (let i = 0; i < 80; i++) { const o = ai4.pick('t', ['A', 'B'], x => x); ai4.learn(o === 'B' ? 1 : -1); }
ai4.eps = 0; assert.strictEqual(ai4.pick('t', ['A', 'B'], x => x), 'B', 'contra el perfil nuevo aprende B');
const back = new AI(0, ai4.mem, { eps: 0, rng: () => 0.5, ctx: 'X:ranged:media' }); assert.strictEqual(back.pick('t', ['A', 'B'], x => x), 'A', 'contra el perfil viejo sigue prefiriendo A');
// 4) endBattle actualiza metadatos y persistencia
const r = ai.endBattle(g); assert(r.win === 1 && ai.mem._meta.games === 1); assert.deepStrictEqual(AI.restore(AI.serialize(ai.mem)), ai.mem);
console.log('ai_adapt OK');
