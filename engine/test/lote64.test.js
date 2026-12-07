const assert=require('assert'); const {Game}=require('../index'); const R=require('../roster'); const U=require('../unit');
(async()=>{ const db=R.loadDB(); const mk=(n,o,c)=>R.makeUnit(db,n,{owner:o,count:c});
  const dsl=db.units||db; const a=R.makeUnit(db,dsl.find(x=>x.name==='VENERABLE DREADNOUGHT'&&(x.rules.abilities||[]).some(y=>/Guidance of the Ancients/.test(y.name))),{owner:0}), b=mk('INTERCESSOR SQUAD',1,5);
  const g=new Game({units:[a,b],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:5,stratagems:[]});
  const msgs=[]; g.notify=async(t)=>{msgs.push(t)}; g.units.forEach(x=>x.location='battlefield'); g.askFn=async(k,p,pl,x)=>x(); require('../unitabil').install(g);
  const ok=(g.unitAbilReport.installed||[]).some(x=>x[0]===a.name&&/tras disparar/.test(x[1])); assert(ok,'instalada '+JSON.stringify(g.unitAbilReport.skipped.filter(x=>x[0]===a.name)));
  a.flags.hitUnits=new Set([b]); const n0=(g.activeEffects||[]).length; await g.trigger('afterShooting',a,'ranged');
  console.log(msgs.slice(-2).join(' | ')); console.log('lote64 OK'); })().catch(x=>{console.error(x.message);process.exit(1)});
