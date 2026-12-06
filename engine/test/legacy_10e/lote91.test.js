const assert=require('assert'); const {Game}=require('../index'); const R=require('../roster'); const UA=require('../unitabil'); const U=require('../unit');
(async()=>{ const db=R.loadDB();
  for(const [n,flag] of [['Sentinel Directives','snapMinHit'],['Flip Belt','ignoreVert']]){ const ds=db.filter(x=>(x.rules.abilities||[]).some(a=>a.name===n)&&x.profiles); assert(ds.length,n+' datasheet');
    let ok=0; for(const d of ds){ const a=R.makeUnit(db,d.name,{owner:0}); const g=new Game({units:[a],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:2,stratagems:[]}); g.notify=async()=>{}; UA.install(g); if(g.unitAbilReport.installed.some(x=>x[1].startsWith(n))){ok++; if(n==='Sentinel Directives')assert.strictEqual(a.flags.snapMinHit,5);} }
    console.log(n,ok+'/'+ds.length); }
  console.log('lote91 OK'); })().catch(x=>{console.error(x.stack||x.message);process.exit(1)});
