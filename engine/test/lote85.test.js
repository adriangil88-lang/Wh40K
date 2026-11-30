const assert=require('assert'); const {Game}=require('../index'); const R=require('../roster'); const U=require('../unit'); const UA=require('../unitabil');
(async()=>{ const db=R.loadDB(); const d=db.find(x=>(x.rules.abilities||[]).some(a=>a.name==='Metalophagic Infection')&&x.profiles);
  const a=R.makeUnit(db,d.name,{owner:0}), e=R.makeUnit(db,'LEMAN RUSS BATTLE TANK',{owner:1});
  const g=new Game({units:[a,e],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:2,stratagems:[]}); g.notify=async()=>{}; g.units.forEach(x=>x.location='battlefield');
  UA.install(g); assert(g.unitAbilReport.installed.some(x=>x[1].startsWith('Metalophagic')),'instalada');
  g.askFn=async(k,p,pl,x)=>k==='useUnitAbility'?true:x(); const w0=U.alive(e)[0].wounds;
  let seq=[5,2]; g.dice.d6=()=>seq.shift()||1; a.flags.hitUnits=new Set([e]);
  await g.trigger('afterShooting',a); assert(U.alive(e)[0].wounds<w0,'D6=5 → herida mortal'); 
  console.log('lote85 OK'); })().catch(x=>{console.error(x.stack||x.message);process.exit(1)});
