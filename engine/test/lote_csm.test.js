const assert=require('assert');const E=require('../effects');const S=require('../stratagems_11e.json');const sc=require('../strat_catalog');
let n=0;for(const s of S){if(!/Chaos Space/i.test(s.faction))continue;const r=E.parseEffect(String(s.effect)+(/note that/i.test(s.restrictions||'')?' '+s.restrictions:''));assert.deepStrictEqual(r.unparsed,[],s.name);n++;}
const get=nm=>S.find(x=>x.name===nm&&/Chaos Space/i.test(x.faction));
assert.deepStrictEqual(sc.windowsOf(get('Mortal Thralls').when,get('Mortal Thralls').target),['shooting.targetsSelected']);
assert.deepStrictEqual(sc.windowsOf(get('Warp-Twisted Terrors').when,get('Warp-Twisted Terrors').target),['movement.afterOwnMove']);
const hk=E.parseEffect(get('Hardened Killers').effect);assert.strictEqual(hk.ops[0].k,'choose');assert.strictEqual(hk.ops[0].opts.length,3);
const sp=E.parseEffect(get('Specimens For The Spider').effect);assert.ok(sp.ops.some(o=>o.k==='sp.arm')&&!sp.ops.some(o=>o.k==='sel.battleshock'));
assert.strictEqual(E.AUGMENTATIONS.length,6);
console.log('csm ok',n);
