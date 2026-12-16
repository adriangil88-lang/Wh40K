// Boarding Actions 11e: «Rules Adaptations» de los destacamentos (engine/boarding_det.js)
const assert = require('assert'); const R = require('../roster'); const bd = require('../boarding_det'); const U = require('../unit');
const db = R.loadDB();
const mk = (n, o) => R.makeUnit(db, n, { owner: o });
const g = { players: [{ detachments: ['Boarding Strike'] }, { detachments: [] }], units: [] };
const a = mk('Intercessor Squad', 0), b = mk('Intercessor Squad', 1);
g.units.push(a, b);
const had = x => (x.sheet.rules.abilities || []).concat(x.sheet.rules.wargear || []).some(y => /objective secured/i.test(y.name)) || (x.sheet.rules.core || []).some(c => /objective secured/i.test(c)) || (x.sheet.rules.faction || []).some(c => /objective secured/i.test(c));
const antes = had(a); bd.applyAdaptations(g);
console.log('Objective Secured antes:', antes, 'después A:', had(a), 'B:', had(b), g._baAdaptReport);
assert.ok(!had(a) || !antes, 'Boarding Strike: Intercessor Squad pierde Objective Secured');
assert.strictEqual(had(b), antes, 'el rival no se ve afectado');
// parseo de todas las líneas
let n = 0, miss = [];
for (const d of bd.J) for (const l of bd.lines(d, 'Rules Adaptations')) { if (/^none/i.test(l)) continue; n++; if (!bd.parseAdapt(l)) miss.push(l); }
assert.ok(n > 250 && miss.length <= 12, 'líneas sin parsear: ' + miss.length);
console.log('lote_boarding_det OK');
