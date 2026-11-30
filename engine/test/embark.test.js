const assert=require('assert'); const {Game,strat,U}=require('../index'); const E=require('../effects'); const S=require('../stratagems_11e.json');
const P={M:6,T:4,Sv:7,InSv:null,W:1,Ld:6,OC:1};
const mk=(o,x,n,kw)=>U.mkUnit({owner:o,name:kw.join(' ')+o,keywords:['INFANTRY',...kw],models:Array.from({length:n},(_,i)=>U.mkModel({prof:{...P},x,y:10+i*1.2,r:0.6,keywords:['INFANTRY',...kw],weapons:[]}))});
(async()=>{
  const inf=mk(0,10,3,['WORLD','EATERS']), tr=mk(0,14,1,['TRANSPORT']); tr.capacity={n:6}; 
  const g=new Game({units:[inf,tr],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:2,stratagems:strat.core,notify:async()=>{},ask:async(k,p,pl,d)=>d()});
  g.phase='movement'; g.turn=1;
  const r=E.parseEffect(S.find(s=>s.name==='Endless Pursuit Of Violence').effect);
  const eff={ops:r.ops.map(o=>({...o})),target:inf,player:0,stratagem:'EPV',undo:[]}; g.activeEffects=[eff];
  await E.applyAsync(g,eff);
  assert.strictEqual(inf.location,'embarked'); assert.strictEqual(inf.embarkedIn,tr);
  console.log('embark OK');
})().catch(e=>{console.error(e);process.exit(1)});

// --- desembarque por estratagema: distancia 6" fijada por el texto y posible enganche ---
(async()=>{
  const mk2=(o,x,n,kw)=>U.mkUnit({owner:o,name:kw.join(' ')+o,keywords:['INFANTRY',...kw],models:Array.from({length:n},(_,i)=>U.mkModel({prof:{...P},x,y:10+i*1.2,r:0.6,keywords:['INFANTRY',...kw],weapons:[]}))});
  const inf=mk2(0,10,2,['WORLD','EATERS']), tr=mk2(0,14,1,['RHINO','TRANSPORT']); tr.capacity={n:6};
  const foe=mk2(1,22,2,[]);
  let asked=null;
  const g=new Game({units:[inf,tr,foe],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:2,stratagems:strat.core,notify:async()=>{},
    ask:async(k,p,pl,d)=>{ if(k==='setUpUnit'){ asked=pl; return {models:U.alive(inf).map((m,i)=>({id:m.id,x:19.5,y:10+i*1.3}))}; } return d(); }});
  g.phase='movement'; g.turn=1; await g.embark(inf,tr); g.tf(inf).embarkedPhase=null; inf.embarkedPhase=null;
  const S2=require('../stratagems_11e.json'); const r=E.parseEffect(S2.find(s=>s.name==='Aggressive Disembarkation'&&/Movement phase/.test(s.when)).effect);
  const eff={ops:r.ops.map(o=>({...o})),target:tr,player:0,stratagem:'AD',undo:[]}; g.activeEffects=[eff];
  await E.applyAsync(g,eff);
  console.log('setUp asked:',asked&&asked.dist,asked&&asked.mode);
  assert(asked&&asked.dist===6&&asked.mode==='stratagem','se pide colocar a 6" por estratagema');
  assert.strictEqual(inf.location,'battlefield');
  console.log('disembark OK');
})().catch(e=>{console.error(e);process.exit(1)});

// --- colocación desde reservas por estratagema (Twisted Mirage): >6" de enemigos y sin carga ---
(async()=>{
  const mk3=(o,x,n,kw)=>U.mkUnit({owner:o,name:kw.join(' ')+o,keywords:['INFANTRY',...kw],models:Array.from({length:n},(_,i)=>U.mkModel({prof:{...P},x,y:10+i*1.2,r:0.6,keywords:['INFANTRY',...kw],weapons:[]}))});
  const a=mk3(0,10,2,['DAEMON']), foe=mk3(1,30,2,[]); a.location='reserves'; U.alive(a).forEach(m=>m.onBattlefield=false);
  let dist=null;
  const g=new Game({units:[a,foe],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:2,stratagems:strat.core,notify:async()=>{},
    ask:async(k,p,pl,d)=>{ if(k==='setUpUnit'){ dist=pl.dist; return {models:U.alive(a).map((m,i)=>({id:m.id,x:20,y:10+i*1.3}))}; } return d(); }});
  g.phase='movement'; g.turn=1; g.round=1;
  const S3=require('../stratagems_11e.json'); const r=E.parseEffect(S3.find(s=>s.name==='Twisted Mirage').effect);
  const eff={ops:r.ops.map(o=>({...o})),target:a,player:0,stratagem:'TM',undo:[]}; g.activeEffects=[eff];
  await E.applyAsync(g,eff);
  assert.strictEqual(dist,6); assert.strictEqual(a.location,'battlefield'); assert(g.tf(a).noCharge,'no elegible para declarar carga');
  console.log('setUpAway OK');
})().catch(e=>{console.error(e);process.exit(1)});
