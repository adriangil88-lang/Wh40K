'use strict';
// spawnNewUnit: los modelos clonados deben pertenecer a la unidad nueva (m.unit), si no controlLevels/ocOf fallan.
const assert = require('assert'), src = require('fs').readFileSync(__dirname + '/../unitabil.js', 'utf8');
const m = /while \(nu\.models\.length < count[^\n]*\n/.exec(src); assert(m, 'bucle de clonado no encontrado');
assert(/unit: nu \}\)\)/.test(m[0]), 'los modelos clonados deben llevar unit: nu');
console.log('lote_spawn_unit OK');
