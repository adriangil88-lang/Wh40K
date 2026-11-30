const assert=require('assert'); const {AI}=require('../ai'); const ai=new AI(0,{}, {eps:0,rng:()=>0.5});
(async()=>{ const h=ai.handler({enemies:()=>[]});
assert.strictEqual(await h('secondaryMode',0,{options:['tactical','fixed']},()=>null),'tactical');
assert.deepStrictEqual((await h('selectFixedMissions',0,{options:['A','B','C'],count:2},()=>null)).length,2);
assert.strictEqual(typeof await h('whenDrawnDiscard',0,{},()=>null),'boolean');
assert.strictEqual(await h('secondaryDiscard',1,{options:['x']},()=>'def'),'def');
console.log('ai missions OK');})().catch(e=>{console.error(e);process.exit(1)});
