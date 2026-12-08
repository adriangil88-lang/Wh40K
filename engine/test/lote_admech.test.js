const assert=require('assert');const E=require('../effects');const S=require('../stratagems_11e.json');const sc=require('../strat_catalog');
let n=0;for(const s of S){if(!/Adeptus Mechanicus/i.test(s.faction))continue;const r=E.parseEffect(String(s.effect)+(/note that/i.test(s.restrictions||'')?' '+s.restrictions:''));assert.deepStrictEqual(r.unparsed,[],s.name);n++;}
const g=nm=>S.find(x=>x.name===nm&&/Mechanicus/i.test(x.faction));
assert.deepStrictEqual(sc.windowsOf(g('Precision Onslaught').when,g('Precision Onslaught').target),['charge.ownDeclared']);
const uw=E.parseEffect(g('Unshackled Wrath').effect).ops[0];assert.strictEqual(uw.options.length,3);
assert.ok(E.parseEffect(g('Defect Scrutiny').effect).ops.some(o=>o.onlySel));
assert.ok(E.OVERRIDES['Predation Protocols']);
console.log('admech ok',n);
