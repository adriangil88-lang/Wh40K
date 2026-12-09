'use strict';
const assert = require('assert');
const D = require('../detrules');
const S = (...k) => new Set(k);
// restricciones en texto plano (Wahapedia 11e): antes no se aplicaban y cualquier CHARACTER podía llevar la mejora
assert.strictEqual(D.plainRestrictionOk(S('INFANTRY', 'CHARACTER', 'PAINBOY'), 'INFANTRY WARBOSS model only.'), false);
assert.strictEqual(D.plainRestrictionOk(S('INFANTRY', 'CHARACTER', 'WARBOSS'), 'INFANTRY WARBOSS model only.'), true);
assert.strictEqual(D.plainRestrictionOk(S('ADEPTUS CUSTODES', 'INFANTRY', 'CHARACTER'), 'ADEPTUS CUSTODES INFANTRY model only.'), true);
assert.strictEqual(D.plainRestrictionOk(S('ADEPTUS CUSTODES', 'VEHICLE', 'CHARACTER'), 'ADEPTUS CUSTODES INFANTRY model only.'), false);
assert.strictEqual(D.plainRestrictionOk(S('AUTARCH WAYLEAPER'), 'AUTARCH or AUTARCH WAYLEAPER model only.'), true);
assert.strictEqual(D.plainRestrictionOk(S('MAGUS', 'CHARACTER'), 'MAGUS, PRIMUS or ACOLYTE ICONWARD model only.'), true);
assert.strictEqual(D.plainRestrictionOk(S('WARBOSS'), 'BIG MEK/BIGBOSS/WARBOSS model only.'), true);
assert.strictEqual(D.plainRestrictionOk(S('NECRONS'), 'ADEPTA SORORITAS model only.'), false);
// texto sucio: no se filtra (comportamiento anterior)
assert.strictEqual(D.plainRestrictionOk(S('X'), 'This warrior wields a weapon. ADEPTUS CUSTODES model only.'), true);
console.log('lote_enh_restr OK');
