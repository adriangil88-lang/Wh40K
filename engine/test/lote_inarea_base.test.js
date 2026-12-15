// 01.04.01: un modelo está «within» un área si cualquier parte de su peana lo está (no solo el centro)
const assert = require('assert'), T = require('../terrain');
const ar = { poly: [[0, 0], [10, 0], [10, 10], [0, 10]], features: [] }, t = (x, y, r, len = 0, rot = 0) => T.inArea({ x, y, r, len, rot }, ar);
assert(t(5, 5, .6) && t(10.4, 5, .6) && !t(10.7, 5, .6) && !t(-.9, -.9, .6) && t(-.5, 5, .6), 'peana redonda');
assert(t(12, 5, .6, 4, 0) && !t(13, 5, .6, 2, 0), 'peana ovalada (cápsula)');
console.log('inarea base ok');
