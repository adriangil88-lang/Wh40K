const assert=require('assert'); const {Game}=require('../index'); const R=require('../roster'); const U=require('../unit');
(async()=>{ const db=R.loadDB(); const mk=(n,o,c)=>R.makeUnit(db,n,{owner:o,count:c});
  const a=mk('ELYSIAN SNIPER SQUAD',0,3), b=mk('INTERCESSOR SQUAD',1,5);
  const g=new Game({units:[a,b],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:5,stratagems:[]});
  g.notify=async()=>{}; g.units.forEach(x=>x.location='battlefield'); require('../unitabil').install(g);
  assert((g.unitAbilReport.installed||[]).some(x=>x[0]===a.name&&/evento/.test(x[1])),'evento instalado');
  const n0=(g.activeEffects||[]).length; await g.trigger('unitRemainedStationary',a,0);
  const e=(g.activeEffects||[]).slice(n0)[0]; assert(e&&e.duration==='nextCommand','efecto con duración hasta próximo mando');
  console.log('lote58 OK'); })().catch(x=>{console.error(x.message);process.exit(1)});
