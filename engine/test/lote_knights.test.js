const assert=require('assert');const E=require('../effects');const S=require('../stratagems_11e.json');const sc=require('../strat_catalog');
let n=0;for(const s of S){if(!/Imperial Knights/i.test(s.faction))continue;const r=E.parseEffect(String(s.effect)+(/note that/i.test(s.restrictions||'')?' '+s.restrictions:''));assert.deepStrictEqual(r.unparsed,[],s.name);n++;}
const g=nm=>S.find(x=>x.name===nm&&/Imperial Knights/i.test(x.faction));
assert.deepStrictEqual(sc.windowsOf(g('Helm Conditioning').when,g('Helm Conditioning').target),['command.bondsmanUsed']);
assert.deepStrictEqual(sc.windowsOf(g('Exemplar’S Wisdom').when,g('Exemplar’S Wisdom').target),['shooting.ownAfterShot']);
const T=require('../terrain');const o={x:0,y:0,locBoost:{owner:0,n:5}};assert.strictEqual(T.controlLevels(o,[],{}).lv[0],5);
console.log('knights ok',n);
