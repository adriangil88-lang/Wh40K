// 14.02 + 01.04.01: un modelo está en rango de un objetivo de terreno si cualquier parte de su peana está dentro del área
const assert = require('assert'), T = require('../terrain');
const poly = [[0, 0], [10, 0], [10, 10], [0, 10]], sc = { areas: [{ id: 'A', poly, polys: [poly], features: [] }] }, o = { areaId: 'A' };
const m = (x, y) => ({ x, y, z: 0, r: .63, len: 0, rot: 0, h: 1 });
assert(T.inRange(m(5, 5), o, sc) && T.inRange(m(10.4, 5), o, sc) && !T.inRange(m(10.8, 5), o, sc), 'rango de objetivo de terreno por peana');
console.log('inrange base ok');
