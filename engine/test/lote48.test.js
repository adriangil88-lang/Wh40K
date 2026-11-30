const assert=require('assert'); const {Game}=require('../index'); const R=require('../roster');
(async()=>{ const db=R.loadDB(); const mk=(n,o,c)=>R.makeUnit(db,n,{owner:o,count:c});
  const run=async(d,n,c,en)=>{ const u=mk(n,0,c); const g=new Game({units:[u,mk(en||'INTERCESSOR SQUAD',1,5)],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:5,stratagems:[]}); g.players[0].detachment=d; g.notify=async()=>{}; g.askFn=async(k,p,pl,x)=>x(); g.units.forEach(x=>x.location='battlefield'); require('../detrules').install(g); await g.trigger('startOfBattle'); return {g,u}; };
  let r=await run('Brandfast Oathband','HEARTHKYN WARRIORS',5); assert((r.g.activeEffects||[]).length>=1);
  r=await run('Corsair Coterie','CORSAIR VOIDSCARRED',5); r=await run('Unending Swarm','TERMAGANTS',10); assert(r.u);
  console.log('lote48 OK'); })().catch(x=>{console.error(x.message);process.exit(1)});
