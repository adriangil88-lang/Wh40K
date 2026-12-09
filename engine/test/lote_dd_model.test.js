'use strict';
const assert = require('assert'), R = require('../roster'), db = R.loadDB();
const u = R.makeUnit(db, 'THE SILENT KING', { owner: 0, count: 1 });
const by = Object.fromEntries(u.models.map(m => [String(m.label).toUpperCase(), m.deadlyDemise]));
assert.strictEqual(by['SZAREKH'], 'D6+3');          // «Deadly Demise D6+3 (Szarekh model only)»
assert.notStrictEqual(by['TRIARCHAL MENHIR'], 'D6+3(SZAREKHMODELONLY)');
console.log('lote_dd_model OK', JSON.stringify(by));
