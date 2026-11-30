const assert=require('assert'); const {Game,strat,U,Dice}=require('../index');
const P={M:6,T:4,Sv:5,InSv:null,W:1,Ld:6,OC:1};
const sword={name:'Sword',range:'Melee',A:2,skill:3,S:5,AP:-1,D:1,abilities:['LETHAL HITS']};
const mk=(o,x,n)=>U.mkUnit({owner:o,name:'U'+o,keywords:['INFANTRY'],models:Array.from({length:n},(_,i)=>U.mkModel({prof:{...P},x,y:10+i*1.2,r:0.6,keywords:['INFANTRY'],weapons:[sword]}))});
(async()=>{
  const a=mk(0,10,3),b=mk(1,16,3); const msgs=[];
  const g=new Game({units:[a,b],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:strat.core,notify:async m=>msgs.push(m),
    ask:async(k,p,pl,d)=>{
      if(k==='selectUnitToShoot')return null;
      if(k==='selectUnitToCharge'&&pl.units.some(u=>u===a))return a;
      if(k==='selectUnitToCharge')return null;
      if(k==='moveUnit'&&pl.type==='charge'){ return {models:U.alive(a).map(m=>({id:m.id,path:[[14.8,m.y]]}))}; }
      if(k==='selectChargeTargets')return [b];
      return d();}});
  g.dice.force(); g.maxRounds=1;
  // forzar tirada de carga alta: 6,6 en la fase de carga del J1. Se consumen dados antes (mando/avance no usan dados salvo battle-shock)
  g.dice.force(6,6);
  await g.playBattle(); console.log(msgs.filter(m=>!m.startsWith('Fase')).slice(0,6));
  console.log('A',U.alive(a).length,'B',U.alive(b).length); console.log('fight tests ran');
})().catch(e=>{console.error(e);process.exit(1)});
