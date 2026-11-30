const assert=require('assert');const E=require('../effects');const {norm}=require('../unitabil');
const c=(t,n)=>{const p=E.parseEffect(norm(t));assert.strictEqual(p.unparsed.length,0,t);assert.strictEqual(p.ops.length,n,t);return p.ops;};
assert.deepStrictEqual(c('Each time this model makes an attack that targets a unit that can FLY, add 1 to the Hit roll.',1)[0].cond,{kw:['FLY']});
assert.strictEqual(c('Each time a ranged attack made by this model targets an enemy INFANTRY unit, improve the Armour Penetration characteristic of that attack by 1.',1)[0].stat,'ap');
assert.strictEqual(c('This unit’s melee attacks have +1 to hit rolls.',1)[0].scope,'melee');
assert.deepStrictEqual(c('This unit’s ranged attacks that target a unit (excluding MONSTER/VEHICLE units) have +1 AP.',1)[0].cond.notKw,['MONSTER','VEHICLE']);
console.log('lote52 ok');
