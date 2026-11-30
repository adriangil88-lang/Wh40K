const assert=require('assert'); const {Game,strat,U}=require('../index'); const E=require('../effects'); const S=require('../stratagems_11e.json');
const P={M:6,T:4,Sv:7,InSv:null,W:1,Ld:6,OC:1};
const gun={name:'Gun',range:24,A:2,skill:2,S:8,AP:-3,D:1,abilities:[]};
const mk=(o,x,n)=>U.mkUnit({owner:o,name:'U'+o,keywords:['INFANTRY'],models:Array.from({length:n},(_,i)=>U.mkModel({prof:{...P},x,y:10+i*1.2,r:0.6,keywords:['INFANTRY'],weapons:[{...gun}]}))});
(async()=>{
  const a=mk(0,10,3),b=mk(1,20,5); const msgs=[];
  const g=new Game({units:[a,b],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:2,stratagems:strat.core,notify:async m=>msgs.push(m),ask:async(k,p,pl,d)=>d()});
  g.turn=1;
  const r=E.parseEffect(S.find(s=>s.name==='Analytic Reprisals').effect);
  const eff={ctx:{attacker:a,active:0},ops:r.ops.map(o=>({...o})),target:b,player:1,stratagem:'Analytic Reprisals',undo:[]};
  g.activeEffects=[eff];
  await E.applyAsync(g,eff);
  console.log(msgs.slice(-3)); assert(U.alive(a).length<3,'la unidad reacciona y dispara al atacante'); console.log('shootreact OK');
})().catch(e=>{console.error(e);process.exit(1)});
