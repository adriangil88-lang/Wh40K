'use strict';
const assert = require('assert');
const raw = require('../detachments_raw.json');
const M = require('../muster');
const byName = n => raw.find(d => d.name === n);
assert.deepStrictEqual(byName('Wurrband').enhancements.map(e => e.name).sort(), ["'Eadbanger", 'Da Krunch', 'Warphead'].sort());
assert.strictEqual(byName('Brute Bosses').enhancements.length, 6);
assert.strictEqual(byName('Sanctified Orators').enhancements[0].name, 'Hagiomnifex');
// Hagiomnifex no cuenta para el total de mejoras
const db = [{ name: 'Canoness', keywords: ['CHARACTER', 'INFANTRY'], faction_keywords: ['ADEPTA SORORITAS'] }];
const ros = [1, 2].map(() => ({ name: 'Canoness', enhancement: { name: 'Hagiomnifex', upgrade: true } }));
const e5 = Array.from({ length: 4 }, (_, i) => ({ name: 'Canoness', enhancement: { name: 'X' + i } }));
const r = M.validateRoster([...e5, { name: 'Canoness', enhancement: { name: 'Hagiomnifex', upgrade: true } }], 'STRIKE FORCE', db, { detachments: ['Sanctified Orators'] });
assert(!r.errors.some(x => /mejoras; el límite/.test(x)), JSON.stringify(r.errors));
const r2 = M.validateRoster([...e5, { name: 'Canoness', enhancement: { name: 'Hagiomnifex', upgrade: true } }], 'STRIKE FORCE', db, {});
assert(r2.errors.some(x => /mejoras; el límite/.test(x)));
console.log('lote_det_nuevos OK');
