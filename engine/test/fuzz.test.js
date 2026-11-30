const {Game,strat,U}=require('../index'); const {AI}=require('../ai');
const P={M:6,T:4,Sv:3,InSv:null,W:2,Ld:6,OC:2}; const rifle={name:'rifle',range:24,A:2,skill:3,S:4,AP:-1,D:1,abilities:['RAPID FIRE 1','LETHAL HITS']}; const sword={name:'sword',range:'Melee',A:3,skill:3,S:4,AP:0,D:1,abilities:['SUSTAINED HITS 1']};
const mk=(o,x,n)=>U.mkUnit({owner:o,name:'U'+o+'x'+x,keywords:['INFANTRY'],models:Array.from({length:n},(_,i)=>U.mkModel({prof:{...P},x,y:8+i*1.4,r:0.6,keywords:['INFANTRY'],weapons:[rifle,sword]}))});
(async()=>{
  for (let seed=1; seed<=20; seed++) {
    const units=[mk(0,8,5),mk(0,12,5),mk(1,50,5),mk(1,46,5)]; const sc={areas:[],objectives:[{id:1,x:30,y:22},{id:2,x:30,y:10}],board:{w:60,h:44}};
    const g=new Game({units,scenario:sc,seed,stratagems:strat.core,maxRounds:5}); let s=seed; const rng=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};
    const ais=[new AI(0,{},{rng}),new AI(1,{},{rng})]; const hs=ais.map(a=>a.handler(g)); g.askFn=async(k,p,pl,d)=>hs[p](k,p,pl,d);
    await g.playBattle();
    const surv=[0,1].map(p=>units.filter(u=>u.owner===p).reduce((s,u)=>s+U.alive(u).length,0));
    ais[0].learn(surv[0]>surv[1]?1:-1); ais[1].learn(surv[1]>surv[0]?1:-1);
    if (seed<=3||seed===20) console.log('seed',seed,'supervivientes',surv,'CP',g.players.map(p=>p.cp),'obj',(sc.objectives.map(o=>o.controller)));
  }
  console.log('fuzz OK');
})().catch(e=>{console.error(e);process.exit(1)});
