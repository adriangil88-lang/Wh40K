const assert=require('assert'); const {Game}=require('../index'); const R=require('../roster');
(async()=>{ const db=R.loadDB(); const mk=(n,o,c)=>R.makeUnit(db,n,{owner:o,count:c});
  const run=async(d,n,c,ask)=>{ const u=mk(n,0,c); const g=new Game({units:[u,mk('INTERCESSOR SQUAD',1,5)],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:5,stratagems:[]}); g.players[0].detachment=d; g.notify=async()=>{}; g.askFn=async(k,p,pl,x)=>ask?ask(k,p,pl,x):x(); g.units.forEach(x=>x.location='battlefield'); require('../detrules').install(g); await g.trigger('startOfBattle'); return {g,u}; };
  let r=await run('Advanced Acquisition Cadre','PATHFINDER TEAM',5); await r.g.trigger('unitSelectedToShoot',r.u,0); assert(r.u.flags.keepHidden,'hidden');
  r=await run('Dread Mob','DEFF DREAD',1,(k,p,pl,x)=>k==='chooseAbilityOption'?pl.options[2]:x()); const n0=(r.g.activeEffects||[]).length; await r.g.trigger('unitSelectedToShoot',r.u,0); assert((r.g.activeEffects||[]).some(e=>e.stratagem==='Try Dat Button!'),'dread'); await r.g.trigger('afterShooting',r.u,0);
  console.log('lote49 OK'); })().catch(x=>{console.error(x.message);process.exit(1)});
