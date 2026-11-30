const assert=require('assert'); const {Game}=require('../index'); const R=require('../roster'); const U=require('../unit');
(async()=>{ const db=R.loadDB(); const mk=(n,o,c)=>R.makeUnit(db,n,{owner:o,count:c});
  const a=mk('WITCHSEEKERS',0,5), b=mk('INTERCESSOR SQUAD',1,5);
  const g=new Game({units:[a,b],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:5,stratagems:[]});
  const msgs=[]; g.notify=async(t)=>{msgs.push(t)}; g.units.forEach(x=>x.location='battlefield'); g.askFn=async(k,p,pl,x)=>x(); require('../unitabil').install(g);
  assert((g.unitAbilReport.installed||[]).some(x=>x[0]===a.name&&/tras disparar/.test(x[1])),'instalada');
  a.flags.hitUnits=new Set([b]); await g.trigger('afterShooting',a,'ranged');
  assert(msgs.some(t=>/test de battle-shock/.test(t)),'test de battle-shock lanzado');
  console.log('lote61 OK'); })().catch(x=>{console.error(x.message);process.exit(1)});
