const assert=require('assert'); const {Game}=require('../index'); const R=require('../roster'); const U=require('../unit'); const E=require('../effects');
(async()=>{ const db=R.loadDB(); const mk=(n,o,c)=>R.makeUnit(db,n,{owner:o,count:c});
  const a=mk('DAEMON PRINCE OF CHAOS WITH WINGS',0,1), b=mk('INTERCESSOR SQUAD',1,5);
  const g=new Game({units:[a,b],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:5,stratagems:[]});
  g.notify=async()=>{}; g.units.forEach(x=>x.location='battlefield'); g.askFn=async(k,p,pl,x)=>k==='useOncePerBattle'?true:x(); require('../unitabil').install(g);
  assert((g.unitAbilReport.installed||[]).some(x=>x[0]===a.name&&/timed/.test(x[1])&&/Hellforged|Once|Wrath|Daemon/i.test(x[1])||x[0]===a.name&&/timed/.test(x[1])),'timed');
  const n0=(g.activeEffects||[]).length; await g.trigger('startOfFight',0);
  const e=(g.activeEffects||[]).slice(n0).find(x=>x.ops.some(o=>o.k==='wep.A'&&o.wname==='hellforged')); assert(e,'+3 A hellforged aplicado');
  console.log('lote66 OK'); })().catch(x=>{console.error(x.message);process.exit(1)});
