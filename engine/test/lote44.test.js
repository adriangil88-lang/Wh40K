const assert=require('assert'); const {Game}=require('../index'); const R=require('../roster');
(async()=>{ const db=R.loadDB(); const mk=(n,o,c)=>R.makeUnit(db,n,{owner:o,count:c});
  const run=async(d,names)=>{ const us=names.map(([n,o,c])=>mk(n,o,c)); const g=new Game({units:us,scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:5,stratagems:[]}); g.players[0].detachment=d; g.notify=async()=>{}; g.askFn=async(k,p,pl,x)=>x(); g.units.forEach(x=>x.location='battlefield'); require('../detrules').install(g); await g.trigger('startOfBattle'); return {g,us}; };
  let {g,us}=await run('Talons of the Emperor',[['CUSTODIAN GUARD',0,3],['ANATHEMA PSYKANA'.length?'WITCHSEEKERS':'',0,3],['INTERCESSOR SQUAD',1,5]]); const names=(g.activeEffects||[]).map(e=>e.stratagem); console.log(names);
  ({g,us}=await run('Crusher Stampede',[['CARNIFEXES',0,1],['INTERCESSOR SQUAD',1,5]])); console.log((g.activeEffects||[]).map(e=>e.stratagem));
  ({g,us}=await run('Final Day',[['NEOPHYTE HYBRIDS',0,5],['INTERCESSOR SQUAD',1,5]])); console.log((g.activeEffects||[]).map(e=>e.stratagem));
  console.log('lote44 OK'); })().catch(x=>{console.error(x.message);process.exit(1)});
