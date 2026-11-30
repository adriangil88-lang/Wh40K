const assert=require('assert'); const {Game,strat,U}=require('../index');
const P={M:6,T:4,Sv:7,InSv:null,W:1,Ld:6,OC:1};
const sword={name:'Sword',range:'Melee',A:6,skill:2,S:8,AP:-3,D:1,abilities:[]};
const mk=(o,x,n,wp)=>U.mkUnit({owner:o,name:'U'+o,keywords:['INFANTRY'],models:Array.from({length:n},(_,i)=>U.mkModel({prof:{...P},x,y:10+i*1.2,r:0.6,keywords:['INFANTRY'],weapons:[wp]}))});
(async()=>{
  const run=async fod=>{
    const a=mk(0,10,3,sword),b=mk(1,11.3,3,sword); if(fod) b.flags.fightOnDeath=0;
    const g=new Game({units:[a,b],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:5,stratagems:strat.core,notify:async()=>{},ask:async(k,p,pl,d)=>d()});
    await g.fight(a,0); return {a:U.alive(a).length,b:U.alive(b).length};
  };
  const off=await run(false), on=await run(true);
  console.log('sin efecto',off,'con efecto',on);
  assert(off.b===0 && off.a===3, 'sin efecto: el defensor muere sin luchar');
  assert(on.a<3, 'con efecto: los modelos destruidos luchan y matan a alguno');
  // variantes: modificador por palabra clave y 'mayor que la ronda'
  const runV=async (flags,round)=>{ const a=mk(0,10,3,sword),b=mk(1,11.3,3,sword); Object.assign(b.flags,flags);
    const g=new Game({units:[a,b],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:5,stratagems:strat.core,notify:async()=>{},ask:async(k,p,pl,d)=>d()}); g.round=round; await g.fight(a,0); return U.alive(a).length; };
  const imposible=await runV({fightOnDeath:7},1);            // 7+ no se puede sacar sin modificador
  assert(imposible===3,'7+ sin modificador: nadie lucha');
  const conMod=await runV({fightOnDeath:7,fodMods:[{n:6,kw:'INFANTRY'}]},1); // +6 → siempre >=7
  assert(conMod<3,'con +6 los modelos destruidos luchan');
  const ronda=await runV({fightOnDeath:0,fodRound:true},6);   // d6 nunca > 6
  assert(ronda===3,'d6 no supera la ronda 6');
  console.log('fod variantes OK');
  console.log('fod OK');
})().catch(e=>{console.error(e);process.exit(1)});
