const assert=require('assert'); const {Game}=require('../index'); const R=require('../roster'); const U=require('../unit'); const UA=require('../unitabil');
(async()=>{ const db=R.loadDB(); const d=db.find(x=>(x.rules.abilities||[]).some(a=>a.name==='Fire Support'&&/disembarked/.test(a.text))&&x.profiles);
  const a=R.makeUnit(db,d.name,{owner:0}), e=R.makeUnit(db,'BOYZ',{owner:1,count:10});
  const g=new Game({units:[a,e],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:2,stratagems:[]}); g.notify=async()=>{}; g.units.forEach(x=>x.location='battlefield');
  UA.install(g); assert(g.unitAbilReport.installed.some(x=>x[1].startsWith('Fire Support')),'Fire Support instalada ('+d.name+')');
  console.log('lote86 OK'); })().catch(x=>{console.error(x.stack||x.message);process.exit(1)});
