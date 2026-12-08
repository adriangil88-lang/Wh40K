const assert=require('assert');const E=require('../effects');const S=require('../stratagems_11e.json');const sc=require('../strat_catalog');
let n=0;for(const s of S){if(!/Chaos Daemons/i.test(s.faction))continue;const r=E.parseEffect(String(s.effect)+(/note that/i.test(s.restrictions||'')?' '+s.restrictions:''));assert.deepStrictEqual(r.unparsed,[],s.name);n++;}
const g=nm=>S.find(x=>x.name===nm&&/Chaos Daemons/i.test(x.faction));
assert.deepStrictEqual(sc.windowsOf(g('Spiteful Demise').when,g('Spiteful Demise').target),['model.destroyed']);
assert.deepStrictEqual(sc.windowsOf(g('The Realm Of Chaos').when,g('The Realm Of Chaos').target),['fight.end']);
console.log('daemons ok',n);
