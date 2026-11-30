const assert = require('assert'); const A = require('../attack'); const U = require('../unit'); const { Dice } = require('../dice');
// Tabla de heridas verificada con imagen
assert.deepStrictEqual([[8,4],[5,4],[4,4],[3,4],[2,4]].map(([s,t])=>A.woundNeeded(s,t)),[2,3,4,5,6]);
// Hit rolls: 1 falla, 6 crítico, >=BS impacta
assert.strictEqual(A.hitRoll(1,2).result,'fail'); assert.strictEqual(A.hitRoll(6,6).result,'crit'); assert.strictEqual(A.hitRoll(3,3).result,'hit'); assert.strictEqual(A.hitRoll(2,3).result,'fail');
const P = { M:6,T:4,Sv:3,InSv:5,W:1,Ld:6,OC:1 };
const mkT = () => U.mkUnit({ owner:1, models:[U.mkModel({prof:{...P},keywords:[]}),U.mkModel({prof:{...P}}),U.mkModel({prof:{...P}})] });
const ctx = () => ({ dice:new Dice(), ask: async (k,p,pl,def)=>def(), notify: async()=>{} });
(async()=>{
  // Ejemplo pág.21: 3 heridas; salvaciones 1 (daña), 2 (>=InSv? no; 2<5 y 2+0<3 -> daña? no: Sv 3+ => 2 <3 daña)
  let c=ctx(), t=mkT(); c.dice.force(4,4,4, 4,4,4, 1,4,6);
  let r=await A.resolveAttackDice(c,[1,2,3].map(()=>({skill:3,S:4,AP:0,D:1})),t);
  assert.strictEqual(r.hits,3); assert.strictEqual(r.wounds,3);
  // saves ordenados 1,4,6: 1 daña(destruye), 4 >=Sv3 falla, 6 falla
  assert.strictEqual(U.alive(t).length,2);
  // Ejemplo AP-1: salvación 3 con AP-1 -> 2 <3 daña; 5 = InSv falla
  c=ctx(); t=mkT(); c.dice.force(4,4, 4,4, 3,5);
  r=await A.resolveAttackDice(c,[1,2].map(()=>({skill:3,S:5,AP:-1,D:1})),t); assert.strictEqual(U.alive(t).length,2);
  // Mortales: no-CHARACTER primero
  const ch=U.mkModel({prof:{...P,W:3},keywords:['CHARACTER']}); const t2=U.mkUnit({owner:1,models:[ch,U.mkModel({prof:{...P,W:2}})]});
  A.mortalWounds(ctx(),t2,2); assert(t2.models[1].destroyed&&!ch.destroyed); A.mortalWounds(ctx(),t2,1); assert.strictEqual(ch.wounds,2);
  // Peligro
  c=ctx(); c.dice.force(2,3,1); const h=A.hazardRolls(c,mkT(),3); assert.strictEqual(h.fails,2);
  console.log('attack tests OK');
})();
(async()=>{
  const P={M:6,T:4,Sv:7,InSv:null,W:2,Ld:6,OC:1}; const mk=()=>U.mkUnit({owner:1,models:[U.mkModel({prof:{...P}}),U.mkModel({prof:{...P}})]});
  const ctx=()=>({dice:new Dice(),ask:async(k,p,pl,d)=>d()});
  // Devastating: crítica (6 herida) -> mortales D=3, un solo modelo (W2) destruido, resto perdido
  let c=ctx(),t=mk(); c.dice.force(4,6); let r=await A.resolveAttackDice(c,[{skill:3,S:4,AP:0,D:3,devastating:true}],t);
  assert.strictEqual(U.alive(t).length,1); assert.strictEqual(r.devMortal,2);
  // Lethal: 6 al impactar -> hiere automáticamente (sin tirada de herida)
  c=ctx(); t=mk(); c.dice.force(6,1); r=await A.resolveAttackDice(c,[{skill:3,S:4,AP:0,D:1,lethal:true}],t); assert.strictEqual(r.wounds,1);
  // Sustained 2: un crítico da 3 impactos
  c=ctx(); t=mk(); c.dice.force(6, 1,1,1); r=await A.resolveAttackDice(c,[{skill:3,S:1,AP:0,D:1,sustained:2}],t); assert.strictEqual(r.hits,3);
  // FNP 5+: dos heridas, tiradas 5 y 1
  c=ctx(); t=mk(); t.models[0].fnp=5; c.dice.force(5,1); A.mortalWounds(c,t,2); assert.strictEqual(t.models[0].wounds,1);
  // Torrent/autoHit
  c=ctx(); t=mk(); c.dice.force(1,1); r=await A.resolveAttackDice(c,[{autoHit:true,S:4,AP:0,D:1}],t); assert.strictEqual(r.hits,1);
  console.log('abilities tests OK');
})();
