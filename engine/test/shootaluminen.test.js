const assert=require('assert'); const {Game}=require('../index'); const R=require('../roster'); const U=require('../unit');
const mk=(det,units)=>{ const g=new Game({units,scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:5,stratagems:[]}); g.players[0].detachment=det; g.notify=async()=>{}; g.askFn=async(k,p,pl,d)=>d(); units.forEach(u=>u.location='battlefield'); require('../detrules').install(g); return g; };
(async()=>{
  const db=R.loadDB(); const e=()=>R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1,count:5});
  const f=R.makeUnit(db,'FULGURITE ELECTRO-PRIESTS',{owner:0,count:3}); f.models[0].prof.W=4; f.models[0].wounds=1; const w0=f.models[0].wounds; const g=mk('Luminen Auto Choir',[f,e()]); await g.trigger('afterFight',f); assert(f.models[0].wounds>w0,'cura'); 
  const o=R.makeUnit(db,'BIG MEK',{owner:0,count:1}); const g2=mk('Shoota Boyz',[o,e()]); await g2.trigger('startOfBattle'); assert(g2.activeEffects.some(x=>x.stratagem==='Dakka! Dakka! Dakka!'),'ok');
  const g3=mk('Realspace Raiders',[R.makeUnit(db,'BIG MEK',{owner:0,count:1}),e()]); await g3.trigger('startOfBattle'); assert((g3.players[0].res.PAIN||0)===0,'sin combinaciones = 0');
  console.log('shootaluminen OK');
})().catch(x=>{console.error(x);process.exit(1)});
