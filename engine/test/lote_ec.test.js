const assert=require('assert');const E=require('../effects');const S=require('../stratagems_11e.json');const sc=require('../strat_catalog');
const get=nm=>S.find(x=>x.name===nm&&/Emperor/i.test(x.faction));
for(const nm of ['Unbound Arrogance','Dark Apparitions','Sustained By Agony','Sycophantic Surge','Outflanking Strike','Devoted Duellists']){const r=E.parseEffect(String(get(nm).effect));assert.deepStrictEqual(r.unparsed,[],nm);}
assert.deepStrictEqual(sc.windowsOf(get('Unbound Arrogance').when,get('Unbound Arrogance').target),['unit.ownKill']);
assert.deepStrictEqual(sc.windowsOf(get('Sustained By Agony').when,get('Sustained By Agony').target),['unit.ownKill']);
console.log('ec ok');
