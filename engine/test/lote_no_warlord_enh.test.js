const assert = require('assert'), M = require('../muster'), R = require('../roster'); const db = R.loadDB();
const a = M.validateArmy([{ name: 'OGRYN BODYGUARD', warlord: true }], 'STRIKE FORCE', db, { faction: 'ASTRA MILITARUM' }); assert.ok(a.errors.some(e => /WARLORD/.test(e)), 'Loyal Protector: no Warlord');
const b = M.validateArmy([{ name: 'CHAOS ACASTUS KNIGHT ASTERIUS', enhancement: 'x' }], 'STRIKE FORCE', db, { faction: 'CHAOS KNIGHTS' }); assert.ok(b.errors.some(e => /Mejoras/.test(e)), 'A Class of Their Own: sin mejoras');
console.log('no warlord/enh ok');
