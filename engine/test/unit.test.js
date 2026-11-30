const assert = require('assert'); const U = require('../unit'); const { Dice } = require('../dice');
const P = { M: 6, T: 4, Sv: 3, InSv: null, W: 2, Ld: 6, OC: 2 };
const mk = (n, o = {}) => U.mkUnit({ models: Array.from({ length: n }, (_, i) => U.mkModel({ prof: { ...P, ...o }, x: i * 1.5, y: 0 })) });
// Ejemplos del apéndice/pág.31
let u = mk(10); u.models.slice(0, 5).forEach(m => m.destroyed = true); assert(U.strengthState(u).atHalf);
u = mk(5); u.models.slice(0, 3).forEach(m => m.destroyed = true); assert(U.strengthState(u).belowHalf && !U.strengthState(u).atHalf);
u = mk(3); u.models[0].destroyed = true; assert(!U.atOrBelowHalf(u)); // 3 -> no puede estar a media fuerza; 2 > 1.5
u = mk(1, { W: 11 }); u.models[0].wounds = 3; assert(U.strengthState(u).belowHalf);
u = mk(1, { W: 11 }); u.models[0].wounds = 5; assert(U.strengthState(u).belowHalf && !U.strengthState(u).atHalf);
u = mk(1, { W: 10 }); u.models[0].wounds = 5; assert(U.strengthState(u).atHalf);
u = mk(1, { W: 10 }); u.models[0].wounds = 6; assert(!U.atOrBelowHalf(u));
// Unidad adjunta: capitán + 5 intercessors (SS 6)
u = mk(6); u.models.slice(0, 3).forEach(m => m.destroyed = true); assert(U.strengthState(u).atHalf);
u.models[3].destroyed = true; assert(U.strengthState(u).belowHalf);
// Liderazgo: 2D6 >= Ld
const d = new Dice(); d.force(3, 3); u = mk(2); assert(U.leadershipRoll(u, d).success);
d.force(2, 3); assert(!U.battleShockRoll(u, d).success && u.battleShocked && U.ocOf(u.models[0]) === null);
// Coherencia
u = mk(3); assert(U.inCoherency(u)); u.models[2].x = 30; assert(!U.inCoherency(u));
u = mk(2); u.models[1].x = 2.0 + 1; assert(U.inCoherency(u)); u.models[1].x = 4; assert(!U.inCoherency(u)); // 3" entre bordes
console.log('unit tests OK');
