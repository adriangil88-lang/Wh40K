'use strict';
// La guarda «if (!foes.length)» de Oath of Moment no debe quedar dentro de un comentario.
const assert = require('assert'), src = require('fs').readFileSync(__dirname + '/../armyrules.js', 'utf8');
assert(/\n\s*if \(!foes\.length\) \{ game\.oathTarget\[p\] = null; return; \}/.test(src));
console.log('lote_oath_guard OK');
