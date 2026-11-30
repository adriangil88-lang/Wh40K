const assert=require('assert'); const {Game}=require('../index'); const R=require('../roster'); const UA=require('../unitabil');
(async()=>{ const db=R.loadDB(); const d=db.find(x=>(x.rules.abilities||[]).some(a=>a.name.startsWith('Wracking')));
  const a=R.makeUnit(db,d.name,{owner:0}); const g=new Game({units:[a],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:2,stratagems:[]}); g.notify=async()=>{};
  UA.install(g); assert(g.unitAbilReport.installed.some(x=>x[1].startsWith('Wracking')),'Wracking Agonies instalada'); console.log('lote89b OK'); })().catch(x=>{console.error(x.stack||x.message);process.exit(1)});
