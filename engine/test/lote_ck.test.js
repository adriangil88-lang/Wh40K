const assert=require('assert');const E=require('../effects');const S=require('../stratagems_11e.json');const sc=require('../strat_catalog');
const get=nm=>S.find(x=>x.name===nm&&/Chaos Knights/i.test(x.faction));
for(const nm of ['Profane Symbiosis','Claimed For The Dark Gods','Animalistic Rage']){const s=get(nm);const r=E.parseEffect(String(s.effect));assert.deepStrictEqual(r.unparsed,[],nm);}
assert.deepStrictEqual(sc.windowsOf(get('Animalistic Rage').when,get('Animalistic Rage').target),['model.destroyed']);
const g=nm=>E.parseEffect(String(get(nm).effect)).ops.map(o=>o.k);
assert.ok(g('Claimed For The Dark Gods').includes('cfdg.arm')&&g('Claimed For The Dark Gods').includes('obj.pickUnit'));
console.log('ck ok');
