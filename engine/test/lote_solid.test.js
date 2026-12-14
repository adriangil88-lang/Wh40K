// 13.11 Solid: el terreno denso no deja trazar línea de visión por huecos cerrados a ≤3" del suelo; por encima de 3" sí (por las aperturas).
const assert = require('assert'), T = require('../terrain');
const sc = { areas: [{ id: 'a', poly: [[4, 0], [6, 0], [6, 10], [4, 10]], features: [{ id: 'f', category: 'dense', height: 8, poly: [[4, 0], [6, 0], [6, 10], [4, 10]], openings: [{ a: [5, 4.5], b: [5, 5.5], zmin: 0.5, zmax: 2.5 }, { a: [5, 4.5], b: [5, 5.5], zmin: 4, zmax: 6 }] }] }], objectives: [] };
const ray = (z) => [[0, 5, z], [10, 5, z]];
assert.strictEqual(T.terrainBlocks(...ray(1.5), sc), true, 'ventana a 1,5" (≤3"): Solid, bloquea');
assert.strictEqual(T.terrainBlocks(...ray(3), sc), true, 'justo a 3": Solid');
assert.strictEqual(T.terrainBlocks(...ray(5), sc), false, 'hueco a 5" (>3"): se ve a través');
assert.strictEqual(T.terrainBlocks(...ray(7), sc), true, 'sin hueco a 7": bloquea');
assert.strictEqual(T.terrainBlocks(...ray(9), sc), false, 'por encima de la altura del terreno: libre');
const sl = JSON.parse(JSON.stringify(sc)); sl.areas[0].features[0].category = 'light';
assert.strictEqual(T.terrainBlocks(...ray(1.5), sl), false, 'terreno light no tiene Solid');
console.log('lote_solid OK');
