// 22.05 Plunging Fire: BS+1 si el atacante está sobre una sección de terreno de ≥3" de altura (o TOWERING a ≤12") y el objetivo tiene modelos a nivel de suelo.
const assert = require('assert'), T = require('../terrain');
const mk = (x, y, z, kw) => ({ x, y, z, h: 1, r: 0.5, mods: {}, keywords: kw || [] });
const feat = h => ({ areas: [{ id: 'a', poly: [[0, 0], [10, 0], [10, 10], [0, 10]], features: [{ id: 'f', category: 'dense', height: h, poly: [[0, 0], [10, 0], [10, 10], [0, 10]], openings: [] }] }], objectives: [] });
const env = h => ({ scenario: feat(h), allModels: [] }), none = { scenario: { areas: [], objectives: [] }, allModels: [] };
const tu = (z, x = 30) => { const m = mk(x, 5, z); const u = { models: [m], flags: {}, keywords: [] }; m.unit = u; return u; };
const A = (z, kw) => { const a = mk(5, 5, z, kw); const u = { models: [a], flags: {}, keywords: [] }; a.unit = u; return a; };
assert.strictEqual(T.plunging(A(3), tu(0), env(3)), true, 'sobre sección de 3" y objetivo en suelo');
assert.strictEqual(T.plunging(A(0), tu(0), env(3)), false, 'atacante a nivel de suelo dentro del área');
assert.strictEqual(T.plunging(A(1), tu(0), env(3)), false, 'a 1" no es una sección de 3"');
assert.strictEqual(T.plunging(A(3), tu(0), env(2)), false, 'terreno de 2" de altura');
assert.strictEqual(T.plunging(A(3), tu(3), env(3)), false, 'ningún objetivo a nivel de suelo');
assert.strictEqual(T.plunging(A(0, ['TOWERING']), tu(0), none), false, 'TOWERING con el objetivo a >12"');
assert.strictEqual(T.plunging(A(0, ['TOWERING']), tu(0, 10), none), true, 'TOWERING con el objetivo a ≤12"');
console.log('lote_plunging OK');
