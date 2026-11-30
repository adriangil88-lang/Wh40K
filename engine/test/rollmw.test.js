const assert=require('assert'); const {Game,strat,U}=require('../index'); const E=require('../effects'); const S=require('../stratagems_11e.json');
const P={M:6,T:4,Sv:7,InSv:null,W:1,Ld:6,OC:1};
const mk=(o,x,n)=>U.mkUnit({owner:o,name:'U'+o,keywords:['INFANTRY'],models:Array.from({length:n},(_,i)=>U.mkModel({prof:{...P},x,y:10+i*1.2,r:0.6,keywords:['INFANTRY'],weapons:[]}))});
(async()=>{
  const a=mk(0,10,4),b=mk(1,11.3,8); const msgs=[];
  const g=new Game({units:[a,b],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:2,stratagems:strat.core,notify:async m=>msgs.push(m),ask:async(k,p,pl,d)=>d()});
  g.dice.force(6,6,6,6);
  const r=E.parseEffect(S.find(s=>s.name==='Sickening Impact').effect);
  const eff={ops:r.ops.map(o=>({...o})),target:a,player:0,stratagem:'Sickening Impact',undo:[]}; g.activeEffects=[eff];
  await E.applyAsync(g,eff);
  console.log(msgs.slice(-2)); assert(U.alive(b).length<8,'las heridas mortales matan modelos'); console.log('rollmw OK');
})().catch(e=>{console.error(e);process.exit(1)});

// --- tablas de resultado (Soulrot Flux) y N dados fijos (Warpflame Gargoyles) ---
(async()=>{
  const S2=require('../stratagems_11e.json'); const A2=require('../unit');
  const mk=(o,x,n)=>A2.mkUnit({owner:o,name:'U'+o,keywords:['INFANTRY'],models:Array.from({length:n},(_,i)=>A2.mkModel({prof:{...P},x,y:10+i*1.2,r:0.6,keywords:['INFANTRY'],weapons:[]}))});
  { const a=mk(0,10,3),b=mk(1,11.3,6); const g=new Game({units:[a,b],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:2,stratagems:strat.core,notify:async()=>{},ask:async(k,p,pl,d)=>d()});
    g.dice.force(6,5); const r=E.parseEffect(S2.find(s=>s.name==='Soulrot Flux').effect); assert(r.auto&&r.ops[0].k==='rollTable');
    const eff={ctx:{mover:b},ops:r.ops.map(o=>({...o})),target:a,player:0,stratagem:'SF',undo:[]}; g.activeEffects=[eff]; await E.applyAsync(g,eff);
    assert(A2.alive(b).length<6,'tirada 6 → 3 heridas mortales al enemigo que se retira'); }
  { const a=mk(0,10,3),b=mk(1,11.3,6); const g=new Game({units:[a,b],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:2,stratagems:strat.core,notify:async()=>{},ask:async(k,p,pl,d)=>d()});
    g.dice.force(6,6,6,6,6,6); const r=E.parseEffect(S2.find(s=>s.name==='Warpflame Gargoyles').effect);
    const eff={ctx:{mover:b},ops:r.ops.map(o=>({...o})),target:a,player:0,stratagem:'WG',undo:[]}; g.activeEffects=[eff]; await E.applyAsync(g,eff);
    assert(A2.alive(b).length<=0||A2.alive(b).length<6,'6 dados con 5+ causan heridas mortales'); }
  console.log('rollTable/count OK');
})().catch(e=>{console.error(e);process.exit(1)});
