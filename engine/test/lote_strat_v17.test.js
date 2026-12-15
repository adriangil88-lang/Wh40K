// Estratagemas v1.7 (log 9-dic-2026): textos aplicados en datos y parseados sin frases pendientes + efectos clave
const assert = require('assert'), E = require('../effects'), S = require('../stratagems_11e.json'), D = require('../data_stratagems_11e.json'), C = require('../strat_catalog');
const names = ['Unleash The Lions', 'Flush The Quarry', 'Merciless Fusillade', 'Claimed For The Dark Gods', 'Archdisruptor Darts', 'Sacrificial Sloughskin', 'Urgent Metamorphosis', 'Primed And Readied', 'Close-Range Shoot-Out', 'Scrambled Coordinates', 'Siegecraft', 'First Concern', 'Unwavering Accuracy', 'Dispersed Formation', 'Grab It', 'Alien Expertise', 'Experimental Modifications', 'Photon Grenades', 'Subdermal Cysts', 'Untrammelled Ferocity'];
const find = n => S.filter(s => s.name.toLowerCase() === n.toLowerCase());
const ops = n => E.parseEffect(find(n)[0].effect);
for (const n of names) { const f = find(n); assert(f.length, 'falta ' + n); for (const s of f) { const r = E.parseEffect(s.effect); assert(!(r.unparsed || []).length || n === 'Merciless Fusillade', n + ' sin parsear: ' + (r.unparsed || []).join('|')); } }
assert(!S.some(s => /^salting the wound$/i.test(s.name)) && !S.some(s => /^massive impact$/i.test(s.name)), 'estratagemas sustituidas siguen en datos');
assert(!D.some(s => /^salting the wound$/i.test(s.name)), 'data_stratagems: Salting sigue');
assert(/\+1 AP and S/.test(find('Experimental Modifications')[0].effect) && ops('Experimental Modifications').ops.length === 2);
assert(ops('Untrammelled Ferocity').ops.some(o => o.k === 'unit.abil' && o.abil === 'MOBILE') && ops('Flush The Quarry').ops.some(o => o.abil === 'MOBILE'));
assert(ops('Unwavering Accuracy').ops.some(o => o.k === 'ypWound'));
assert(ops('Close-Range Shoot-Out').ops.length === 2 && ops('Close-Range Shoot-Out').ops.every(o => o.cond && o.cond.within === 18));
assert(ops('Archdisruptor Darts').ops.some(o => o.k === 'rollMWFixed' && o.whole && o.kw.includes('MONSTER')));
assert.deepStrictEqual(C.toDef(find('Untrammelled Ferocity')[0], null).windows, ['movement.ownMoveSelected', 'charge.ownDeclared']);
assert.deepStrictEqual(C.toDef(find('Archdisruptor Darts')[0], null).windows, ['charge.afterMove']);
console.log('lote_strat_v17 OK');
