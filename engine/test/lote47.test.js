const assert=require('assert'); const {Game}=require('../index'); const R=require('../roster');
(async()=>{ const db=R.loadDB(); const mk=(n,o,c)=>R.makeUnit(db,n,{owner:o,count:c});
  const run=async(d,n,c)=>{ const u=mk(n,0,c); const g=new Game({units:[u,mk('INTERCESSOR SQUAD',1,5)],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:5,stratagems:[]}); g.players[0].detachment=d; g.notify=async()=>{}; g.askFn=async(k,p,pl,x)=>x(); g.units.forEach(x=>x.location='battlefield'); require('../detrules').install(g); await g.trigger('startOfBattle'); return {g,u}; };
  let r=await run('Guardian Battlehost','GUARDIAN DEFENDERS',5); console.log((r.g.activeEffects||[]).length);
  r=await run('Host of Ascension','NEOPHYTE HYBRIDS',5); await r.g.trigger('unitSetUp',r.u,0); assert((r.g.activeEffects||[]).some(e=>e.stratagem==='A Perfect Ambush'));
  r=await run('Hammer of the Emperor','LEMAN RUSS BATTLE TANK',3); await r.g.trigger('unitAdvancing',r.u,0); assert(r.u.flags.noAdvRoll,'sin tirada');
  r=await run('Hearthband','EINHYR HEARTHGUARD',5); console.log((r.g.activeEffects||[]).length);
  console.log('lote47 OK'); })().catch(x=>{console.error(x.message);process.exit(1)});
