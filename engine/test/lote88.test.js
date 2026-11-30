const assert=require('assert'); const {Game}=require('../index'); const R=require('../roster'); const UA=require('../unitabil');
(async()=>{ const db=R.loadDB(); const ds=db.filter(x=>(x.rules.abilities||[]).some(a=>a.name==='Scuttling Walker')&&x.profiles);
  console.log(ds.map(d=>d.name).join(', '));
  for(const d of ds){ const a=R.makeUnit(db,d.name,{owner:0});
    const g=new Game({units:[a],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:2,stratagems:[]}); g.notify=async()=>{}; g.units.forEach(x=>x.location='battlefield');
    UA.install(g); console.log(d.name, g.unitAbilReport.installed.some(x=>x[1].startsWith('Scuttling')), JSON.stringify(a.flags.mtm)); }
  const d=ds[0], a=R.makeUnit(db,d.name,{owner:0}); const g=new Game({units:[a],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:2,stratagems:[]}); UA.install(g);
  assert(a.flags.mtm&&a.flags.mtm.models&&a.flags.mtm.terrain,'mtm activo'); console.log('lote88 OK'); })().catch(x=>{console.error(x.stack||x.message);process.exit(1)});
