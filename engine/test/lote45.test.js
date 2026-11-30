const assert=require('assert'); const {Game}=require('../index'); const R=require('../roster');
(async()=>{ const db=R.loadDB(); const mk=(n,o,c)=>R.makeUnit(db,n,{owner:o,count:c});
  const run=async(d,n)=>{ const u=mk(n,0,5); const g=new Game({units:[u,mk('INTERCESSOR SQUAD',1,5)],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:5,stratagems:[]}); g.players[0].detachment=d; g.notify=async()=>{}; g.askFn=async(k,p,pl,x)=>x(); g.units.forEach(x=>x.location='battlefield'); require('../detrules').install(g); await g.trigger('startOfBattle'); u.flags.actionWhileEngaged=true; return {g,u}; };
  let {g,u}=await run('Runt Swarm','GRETCHIN'); u.location='battlefield'; g.tf(u).advanced=true; assert(g.canStartAction(u,'x'),'gretchin tras avance'); g.tf(u).advanced=false; g.tf(u).fellBack=true; assert(g.canStartAction(u,'x'),'tras retirada');
  ({g,u}=await run('Hand of the Dynasty','IMMORTALS')); g.tf(u).advanced=true; assert(g.canStartAction(u,'x'),'immortals tras avance'); g.tf(u).advanced=false; g.tf(u).fellBack=true; assert(!g.canStartAction(u,'x'),'no tras retirada');
  ({g,u}=await run('Fateful Performance','TROUPE')); await g.trigger('beforeChargeRoll',u,0); assert(u.flags.mtm&&u.flags.mtm.models,'mtm');
  console.log('lote45 OK'); })().catch(x=>{console.error(x.message);process.exit(1)});
