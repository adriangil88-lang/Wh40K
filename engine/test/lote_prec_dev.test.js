// 24.28.01: los mortales de un ataque PRECISION + DEVASTATING WOUNDS se aplican primero al grupo CHARACTER elegido.
const assert=require('assert');const A=require('../attack'),U=require('../unit'),{Dice}=require('../dice');
(async()=>{
  const P={M:6,T:4,Sv:7,InSv:null,W:2,Ld:6,OC:1};
  const ch=U.mkModel({prof:{...P,W:3},keywords:['CHARACTER']}), s1=U.mkModel({prof:{...P}}), s2=U.mkModel({prof:{...P}});
  const t=U.mkUnit({owner:1,models:[s1,s2,ch]});
  const c={dice:new Dice(),ask:async(k,p,pl,d)=>d(),notify:async()=>{},precisionGroups:(order)=>order.filter(g=>g.models.some(m=>(m.keywords||[]).includes('CHARACTER')))};
  c.dice.force(4,6);
  await A.resolveAttackDice(c,[{skill:3,S:4,AP:0,D:2,devastating:true,precision:true}],t);
  assert(ch.wounds<3||ch.destroyed,'el CHARACTER recibe los mortales');
  assert(!s1.destroyed&&!s2.destroyed,'los guardaespaldas no');
  console.log('lote_prec_dev ok');
})();
