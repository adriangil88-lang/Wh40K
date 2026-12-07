const assert=require('assert'); const {Game}=require('../index'); const R=require('../roster'); const U=require('../unit');
(async()=>{ const db=R.loadDB(); const mk=(n,o,c)=>R.makeUnit(db,n,{owner:o,count:c});
  const a=mk('RAZORBACK',0,1), inf=mk('INTERCESSOR SQUAD',0,5), b=mk('INTERCESSOR SQUAD',1,5);
  const g=new Game({units:[a,inf,b],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:5,stratagems:[]});
  const msgs=[]; g.notify=async(t)=>{msgs.push(t)}; g.units.forEach(x=>x.location='battlefield'); g.askFn=async(k,p,pl,x)=>x(); require('../unitabil').install(g);
  const ok=(g.unitAbilReport.installed||[]).some(x=>x[0]===a.name&&/Fire Support/.test(x[0]+x[1]+x[2])); assert(ok,'instalada '+JSON.stringify(g.unitAbilReport.skipped.filter(x=>x[0]===a.name)));
  g.tf(inf).disembarkedFrom=a; g.phase='shooting'; g.active=0; a.flags.hitUnits=new Set([b]); const n0=(g.activeEffects||[]).length; await g.trigger('afterShooting',a,'ranged');
  const e=(g.activeEffects||[]).slice(n0)[0]; assert(e&&e.target===inf,'efecto en unidad desembarcada');
  console.log('lote63 OK'); })().catch(x=>{console.error(x.message);process.exit(1)});
