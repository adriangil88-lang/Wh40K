// Habilidades núcleo de la ficha (rules.core) cableadas al motor
const assert = require('assert'), R = require('../roster'), U = require('../unit'), db = R.loadDB();
const rh = R.makeUnit(db, 'RHINO', { owner: 0 });
assert.strictEqual(rh.models[0].deadlyDemise, 'D3', 'Rhino: Deadly Demise D3');
assert.strictEqual(rh.firingDeckX, 2, 'Rhino: Firing Deck 2');
const sh = R.makeUnit(db, 'AETHON SHAAN', { owner: 0 });
assert(U.unitHas(sh, 'LONE OPERATIVE') && U.unitHas(sh, 'STEALTH') && U.unitHas(sh, 'DEEP STRIKE'), 'Aethon Shaan: Lone Operative, Stealth, Deep Strike');
assert.strictEqual(sh.loneRange, 12);
const lr = R.makeUnit(db, 'LAND RAIDER', { owner: 0 });
assert.strictEqual(lr.models[0].deadlyDemise, 'D6');
// Scouts / FNP desde la base de datos
const all = Object.values(db); const sc = all.find(d => (d.rules.core || []).some(c => /^scouts \d+/i.test(c)) && !d.not11e), fn = all.find(d => (d.rules.core || []).some(c => /^feel no pain \d/i.test(c)) && !d.not11e);
const us = R.makeUnit(db, sc, { owner: 0 }), uf = R.makeUnit(db, fn, { owner: 0 });
assert(us.models.every(m => m.scouts > 0), 'Scouts X'); assert(uf.models.every(m => m.fnp >= 2 && m.fnp <= 6), 'Feel No Pain X+');
console.log('core11 ok');
