// 13.09 errata: terreno ligero también oculta; 13.11.01 gone to ground: −3" al detection range
const assert = require('assert'), T = require('../terrain'), U = require('../unit');
const mkm = (x, y, kw) => U.mkModel({ prof: { M: 6, T: 4, Sv: 3, W: 1, Ld: 6, OC: 1 }, x, y, r: .6, keywords: kw || ['INFANTRY'] });
const light = { areas: [{ id: 'L', poly: [[0, 0], [10, 0], [10, 10], [0, 10]], features: [{ id: 'l1', category: 'light', poly: [[1, 1], [2, 1], [2, 2], [1, 2]], height: 1 }] }], objectives: [] };
const b = mkm(5, 5), u = U.mkUnit({ owner: 1, name: 'B', keywords: ['INFANTRY'], models: [b] });
assert(T.isHidden(b, light, { turn: 3, prevTurn: 2 }), 'en terreno ligero también está oculto (errata 13.09)');
u.flags.rangedAttackedTurn = 3; assert(!T.isHidden(b, light, { turn: 3, prevTurn: 2 }), 'disparó este turno → no oculto');
console.log('hidden11 ok');
