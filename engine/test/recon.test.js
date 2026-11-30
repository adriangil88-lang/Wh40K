const assert=require('assert'); const {Game}=require('../index'); const R=require('../roster'); const U=require('../unit');
(async()=>{
  const db=R.loadDB(); const a=R.makeUnit(db,'SCOUT SENTINELS',{owner:0,count:1}), e=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1,count:5}); for(const u of [a,e]) u.location='battlefield';
  a.models[0].x=20;a.models[0].y=20; e.models.forEach((m,i)=>{m.x=28;m.y=19+i});
  const g=new Game({units:[a,e],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:5,stratagems:[]}); g.players[0].detachment='Designation Force'; g.notify=async()=>{}; g.askFn=async(k,p,pl,d)=>d(); delete g.env;
  require('../detrules').install(g); const d0=e.models[0].mods.detectionRange??15; await g.trigger('startOfShooting',0); assert.strictEqual(e.models[0].mods.detectionRange,d0+3,'+3"');
  await g.trigger('startOfShooting',0); assert.strictEqual(e.models[0].mods.detectionRange,d0+3,'no acumula al renovar');
  const g2=new Game({units:[a,e],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:5,stratagems:[]}); g2.players[0].detachment='Auric Champions'; g2.notify=async()=>{}; g2.askFn=async(k,p,pl,d)=>d(); require('../detrules').install(g2); await g2.trigger('startOfCommand',0);
  console.log('recon OK');
})().catch(x=>{console.error(x);process.exit(1)});
