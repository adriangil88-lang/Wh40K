// Misiones de Boarding Actions 11e: datos de mapas y arranque
const assert = require('assert'); const BM = require('../boarding_missions');
const ks = Object.keys(BM.MISSIONS); assert.strictEqual(ks.length, 15);
for (const k of ks) { const s = BM.scenarioFor(k); assert(s.walls.length > 20 && s.hatchways.length > 5, k); assert(s.entryZones.some(z => z.role === 'attacker' || z.role === 'defender' || z.role === 'patrol' || z.role === 'guard'), k); assert(s.board.w === 27.7 && s.board.h >= 47.8, k); }
assert.strictEqual(BM.byD33(11), 'ACCESS_JUNCTION_PRIMUS'); assert.strictEqual(BM.byD6(6), 'CORRUPT_THE_MACHINE_SPIRIT');
console.log('lote_boarding_missions OK');
