const assert=require('assert');const E=require('../effects');const S=require('../stratagems_11e.json');const sc=require('../strat_catalog');
let n=0;for(const s of S){if(!/Thousand Sons/i.test(s.faction))continue;const r=E.parseEffect(String(s.effect)+(/note that/i.test(s.restrictions||'')?' '+s.restrictions:''));assert.deepStrictEqual(r.unparsed,[],s.name);n++;}
const g=nm=>S.find(x=>x.name===nm&&/Thousand Sons/i.test(x.faction));
assert.deepStrictEqual(sc.windowsOf(g('Destined By Fate').when,g('Destined By Fate').target),['save.failed']);
assert.deepStrictEqual(sc.windowsOf(g('Arcane Focus').when,g('Arcane Focus').target),['shooting.ritualTest']);
assert.deepStrictEqual(sc.windowsOf(g('Gift Of Change').when,g('Gift Of Change').target),['model.destroyed']);
console.log('ts ok',n);
