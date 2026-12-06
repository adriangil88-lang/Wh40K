const assert = require('assert'); const E = require('../effects'), D = require('../detrules'), S = require('../stratagems_11e.json'), R = require('../detachments_raw.json');
const names = ['Rollin’ Deff', 'More Dakka!', 'Speedwaaagh!', 'Freebooter Krew', 'Sanctified Orators'];
for (const n of names) { assert(R.find(d => d.name === n), 'raw ' + n); assert(D.RULES[D.norm(n)], 'rule ' + n); }
const st = S.filter(s => names.includes(s.detachment)); assert.strictEqual(st.length, 18);
const auto = st.filter(s => E.parseEffect(s.effect).auto).length; assert(auto >= 15, 'auto ' + auto);
assert.strictEqual(E.parseEffect(S.find(s => s.name === 'Brutal Broadside').effect).ops[0].abil, 'RAPID FIRE A');
assert.strictEqual(E.parseEffect(S.find(s => s.name === 'Ded Killy Construction').effect).ops.length, 2);
for (const e of ['Git-spotter Squig', 'Master Meknologist', 'Dead Shiny Shootas']) { const en = R.find(d => d.name === (e === 'Git-spotter Squig' ? 'Freebooter Krew' : e === 'Master Meknologist' ? 'Speedwaaagh!' : 'More Dakka!')).enhancements.find(x => x.name === e); assert(D.parseEnhancement(en.text).ops.length, e); }
console.log('new5 ok');
