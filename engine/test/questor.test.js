const assert=require('assert'); const {Game}=require('../index'); const R=require('../roster'); const U=require('../unit');
(async()=>{
  const db=R.loadDB(); const D=Array.isArray(db)?db:Object.values(db);
  const ik=R.makeUnit(db,'ARMIGER HELVERIN',{owner:0,count:1}); const am=D.find(u=>(u.faction_keywords||[]).includes('Adeptus Mechanicus')&&(u.keywords||[]).some(k=>/TECH-PRIEST/i.test(k)));
  const tp=R.makeUnit(db,am.name,{owner:0,count:1}); const e=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1,count:5}); for(const u of [ik,tp,e]) u.location='battlefield';
  ik.models[0].x=20;ik.models[0].y=20; tp.models[0].x=22;tp.models[0].y=20; ik.models[0].wounds=ik.models[0].prof.W-5; const w0=ik.models[0].wounds;
  const g=new Game({units:[ik,tp,e],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:5,stratagems:[]});
  g.players[0].detachment='Questor Forgepact'; g.notify=async()=>{}; g.askFn=async(k,p,pl,d)=>d();
  require('../detrules').install(g); await g.trigger('startOfBattle'); assert(g.activeEffects.some(x=>x.stratagem==='Assisted Targeting'),'aura');
  await g.trigger('startOfCommand',0); assert(ik.models[0].wounds>w0,'curación');
  console.log('questor OK',am.name);
})().catch(x=>{console.error(x);process.exit(1)});
