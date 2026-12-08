const assert = require('assert'); const E = require('./../effects.js'); const S = require('./../stratagems_11e.json');
for (const n of ['Grip Of The Walking Pox', 'Putrid Detonation', 'Masters of the Void', 'Displacer Field', 'Selfless Bodyguard']) {
  const s = S.find(x => x.name.toLowerCase() === n.toLowerCase());
  const r = E.parseEffect(s.effect + (s.restrictions && /note that/i.test(s.restrictions) ? ' ' + s.restrictions : ''));
  assert.deepStrictEqual(r.unparsed, [], n + ' sin parsear: ' + JSON.stringify(r.unparsed));
}
const ks = n => E.parseEffect(S.find(x => x.name === n).effect).ops.map(o => o.k);
assert(ks('Displacer Field').includes('postShootMove') && ks('Displacer Field').includes('unit.inv'));
assert(ks('Grip Of The Walking Pox').includes('gripPox') && ks('Grip Of The Walking Pox').includes('gripPox.count'));
assert(ks('Putrid Detonation').includes('dd.afflict') && ks('Putrid Detonation').includes('model.ddAuto'));
assert(ks('Masters of the Void').includes('mastersVoid'));
assert(ks('Selfless Bodyguard').includes('unit.flag'));
console.log('ia_dg ok');
{ const C = require('./../strat_catalog.js'); const s = S.find(x => x.name === 'Aggressive Disembarkation' && /Gauntlet/.test(x.detachment));
  assert.deepStrictEqual(C.windowsOf(s.when, s.target), ['disembark.selected']);
  const r = E.parseEffect(s.effect); assert.deepStrictEqual(r.unparsed, []); assert(r.ops.some(o => o.k === 'disembark.near'));
  const ed = S.find(x => x.name === 'Emperor’s Domain'); assert.deepStrictEqual(E.parseEffect(ed.effect).unparsed, []); console.log('disembark ok'); }
