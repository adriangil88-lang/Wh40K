const assert=require('assert'); const {Game,strat,U}=require('../index'); const C=require('../strat_catalog'); const S=require('../stratagems_11e.json');
const P={M:6,T:4,Sv:7,InSv:null,W:1,Ld:6,OC:1};
const gun={name:'Gun',range:24,A:2,skill:4,S:4,AP:0,D:1,abilities:[]};
const mk=(o,x,n)=>U.mkUnit({owner:o,name:'U'+o,keywords:['INFANTRY'],models:Array.from({length:n},(_,i)=>U.mkModel({prof:{...P},x,y:10+i*1.2,r:0.6,keywords:['INFANTRY'],weapons:[{...gun}]}))});
(async()=>{
  const c=S.find(s=>s.name==='Festering Miasma'&&/Shooting phase/i.test(s.when)); assert(c,'Festering Miasma existe');
  const def=C.toDef(c); assert(def.windows.some(w=>w.endsWith('targetsSelected')),'ventana targetsSelected');
  const a=mk(0,10,3),b=mk(1,20,5); b.keywords.push('HERETIC ASTARTES'); b.models.forEach(m=>m.keywords.push('HERETIC ASTARTES')); const offered=[];
  const g=new Game({units:[a,b],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:2,stratagems:[...strat.core,def],notify:async()=>{},
    ask:async(k,p,pl,d)=>{ if(k==='useStratagem') offered.push({p,w:pl.window,names:pl.options.map(o=>o.name)}); return d(); }});
  g.players[1].cp=3; g.phase='shooting'; g.active=0; g.turn=1;
  await g.shoot(a,'normal',{});
  console.log(def.name,JSON.stringify(offered).slice(0,200));
  assert(offered.some(o=>o.p===1&&o.w==='shooting.targetsSelected'),'el defensor recibe la oferta antes de resolver los ataques');
  console.log('windows OK');
})().catch(e=>{console.error(e);process.exit(1)});

// --- ventana "justo después de que una unidad enemiga termine un movimiento" ---
(async()=>{
  const c=S.find(s=>s.name==='Harrying Hounds'); const def=C.toDef(c);
  const mk2=(o,x,n,kw)=>U.mkUnit({owner:o,name:'U'+o,keywords:['INFANTRY',...kw],models:Array.from({length:n},(_,i)=>U.mkModel({prof:{...P},x,y:10+i*1.2,r:0.6,keywords:['INFANTRY',...kw],weapons:[]}))});
  const a=mk2(0,10,2,[]),b=mk2(1,16,2,['WAR DOG']),far=mk2(1,50,2,['WAR DOG']); const offered=[];
  const g=new Game({units:[a,b,far],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:2,stratagems:[...strat.core,def],notify:async()=>{},
    ask:async(k,p,pl,d)=>{ if(k==='moveUnit') return {models:U.alive(a).map(m=>({id:m.id,path:[[m.x+2,m.y]]}))}; if(k==='useStratagem') offered.push({p,w:pl.window,t:pl.options.map(o=>o.targets.map(x=>x.name))}); return d(); }});
  g.players[1].cp=3; g.phase='movement'; g.active=0; g.turn=1;
  await g.runMove(a,0,'normal',{maxFor:()=>6},{});
  console.log(JSON.stringify(offered));
  assert(offered.some(o=>o.p===1&&o.w==='movement.afterEnemyMove'&&o.t[0].length===1),'solo la unidad a ≤8" es objetivo válida');
  console.log('afterEnemyMove OK');
})().catch(e=>{console.error(e);process.exit(1)});

// --- ventanas: tras retirarse una unidad propia, y tras ser destruida ---
(async()=>{
  const A=require('../attack');
  const mk3=(o,x,n,kw)=>U.mkUnit({owner:o,name:'U'+o,keywords:['INFANTRY',...kw],models:Array.from({length:n},(_,i)=>U.mkModel({prof:{...P},x,y:10+i*1.2,r:0.6,keywords:['INFANTRY',...kw],weapons:[]}))});
  { const def=C.toDef(S.find(s=>s.name==='Cunning Hunter')); const a=mk3(0,10,2,['WAR DOG']),b=mk3(1,30,2,[]); const offered=[];
    const g=new Game({units:[a,b],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:2,stratagems:[...strat.core,def],notify:async()=>{},
      ask:async(k,p,pl,d)=>{ if(k==='moveUnit') return {models:U.alive(a).map(m=>({id:m.id,path:[[m.x-2,m.y]]}))}; if(k==='useStratagem') offered.push({p,w:pl.window}); return d(); }});
    g.players[0].cp=3; g.phase='movement'; g.active=0; g.turn=1;
    await g.runMove(a,0,'fallback',{maxFor:()=>6},{});
    assert(offered.some(o=>o.p===0&&o.w==='movement.afterOwnFallBack'),'Cunning Hunter se ofrece tras retirarse'); }
  { const c=S.find(s=>s.name==='Spiteful Demise'&&/CHAOS KNIGHTS/.test(s.when)); const def=C.toDef(c);
    const a=mk3(0,10,1,['CHAOS','KNIGHTS','CHARACTER']),b=mk3(1,30,1,[]); const offered=[];
    const g=new Game({units:[a,b],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:2,stratagems:[...strat.core,def],notify:async()=>{},
      ask:async(k,p,pl,d)=>{ if(k==='useStratagem') offered.push({p,w:pl.window}); return d(); }});
    g.players[0].cp=3; g.phase='fight'; g.active=1; g.turn=1;
    A.mortalWounds(g.ctx(),a,5); await g.flushDestroyed();
    assert(offered.some(o=>o.p===0&&o.w==='unit.destroyed'),'Spiteful Demise se ofrece al ser destruida la unidad'); }
  console.log('fallback+destroyed OK');
})().catch(e=>{console.error(e);process.exit(1)});

// --- condición "dentro del alcance de un objetivo" en la ventana ---
(async()=>{
  const def=C.toDef(S.find(s=>s.name==='Stalking Focus'));
  const run=async onObj=>{
    const mk4=(o,x,kw)=>U.mkUnit({owner:o,name:'U'+o,keywords:['INFANTRY',...kw],models:[U.mkModel({prof:{...P},x,y:10,r:0.6,keywords:['INFANTRY',...kw],weapons:[{...gun}]})]});
    const a=mk4(0,10,[]),b=mk4(1,20,['WAR','DOG']); const offered=[];
    const sc={areas:[],objectives:[{id:1,x:onObj?20:40,y:10,controller:null}],board:{w:60,h:44}};
    const g=new Game({units:[a,b],scenario:sc,seed:2,stratagems:[...strat.core,def],notify:async()=>{},ask:async(k,p,pl,d)=>{ if(k==='useStratagem') offered.push(pl.window); return d(); }});
    g.players[1].cp=3; g.phase='shooting'; g.active=0; g.turn=1; await g.shoot(a,'normal',{}); return offered.length>0; };
  assert(await run(true),'con objetivo al alcance se ofrece'); assert(!(await run(false)),'sin objetivo no se ofrece');
  console.log('objective-range window OK');
})().catch(e=>{console.error(e);process.exit(1)});
