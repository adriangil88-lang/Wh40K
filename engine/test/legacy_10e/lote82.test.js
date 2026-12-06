const assert=require('assert'); const {Game}=require('../index'); const R=require('../roster'); const U=require('../unit'); const EF=require('../effects');
(async()=>{ const db=R.loadDB(); const UA=require('../unitabil');
  const hasN=(g,n)=>g.unitAbilReport.installed.some(x=>x[1].startsWith(n));
  const names=['Destructor','Targeting Array','Armoured Spearhead'];
  const withAb=n=>db.find(d=>(d.rules.abilities||[]).some(a=>a.name===n)&&d.profiles);
  const out=[];
  for(const n of names){ const d=withAb(n); if(!d){out.push(n+': sin datasheet');continue;}
    const a=R.makeUnit(db,d.name,{owner:0}), e=R.makeUnit(db,'BOYZ',{owner:1,count:10});
    const g=new Game({units:[a,e],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:2,stratagems:[]}); g.notify=async()=>{}; g.units.forEach(x=>x.location='battlefield');
    UA.install(g); out.push(n+' ('+d.name+'): '+(hasN(g,n)?'instalada':'NO')); assert(hasN(g,n),n+' debe instalarse'); 
    if(n==='Targeting Array'){ g.askFn=async(k,p,pl,x)=>k==='chooseAbilityOption'?'Repetir una tirada de herir':x(); await g.trigger('unitSelectedToShoot',a,0); assert.deepStrictEqual(a.flags.freeRr,{hit:0,wound:1}); } }
  console.log(out.join('\n')); console.log('lote82 OK'); })().catch(x=>{console.error(x.stack||x.message);process.exit(1)});
