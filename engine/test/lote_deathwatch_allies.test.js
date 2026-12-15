// Deathwatch Support · Deathwatch Allies (v1.7): 1 KILL TEAM + 1 CHARACTER, sin WARLORD DEATHWATCH
const assert = require('assert'), M = require('../muster'), db = require('../units_db.json');
const mkl = ns => ns.map(n => ({ name: n, keywords: (db.find(u => u.name === n) || {}).keywords }));
const v = (l, f = 'BLOOD ANGELS') => M.validateArmy(l, 'STRIKE FORCE', db, { faction: f, detachments: ['Deathwatch Support'] }).errors;
assert.deepStrictEqual(v(mkl(['WATCH CAPTAIN ARTEMIS', 'KILL TEAM CASSIUS'])), []);
assert(v(mkl(['KILL TEAM CASSIUS', 'KILL TEAM CASSIUS'])).some(e => /KILL TEAM; el máximo es 1/.test(e)));
const w = mkl(['KILL TEAM CASSIUS']); w[0].warlord = true; assert(v(w).some(e => /WARLORD/.test(e)));
assert.deepStrictEqual(M.validateArmy(mkl(['KILL TEAM CASSIUS', 'KILL TEAM CASSIUS']), 'STRIKE FORCE', db, { faction: 'DEATHWATCH', detachments: ['Deathwatch Support'] }).errors.filter(e => /Deathwatch Allies/.test(e)), []);
console.log('lote_deathwatch_allies OK');
