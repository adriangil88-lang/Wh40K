const assert=require('assert'); const {Game}=require('../index'); const R=require('../roster'); const U=require('../unit');
const mkg=async(det,ask)=>{ const db=R.loadDB(); const a=R.makeUnit(db,'BROKHYR THUNDERKYN',{owner:0,count:3}), e=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1,count:5}); for(const u of [a,e]) u.location='battlefield';
  const g=new Game({units:[a,e],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:5,stratagems:[]}); g.players[0].detachment=det; g.notify=async()=>{}; g.askFn=async(k,p,pl,d)=>ask(k,p,pl,d);
  require('../detrules').install(g); require('../armyrules').install(g); await g.trigger('startOfBattle'); return {g,a,e}; };
(async()=>{
  let {g,e}=await mkg('Needgaard Oathband',(k,p,pl,d)=>d()); g.players[0].res.YP=0; await g.trigger('unitDestroyed',e); assert.strictEqual(g.players[0].res.YP,1,'+1 YP');
  let r=await mkg('Mercenary Oathband',(k,p,pl,d)=>k==='useYpSwitch'?true:d()); r.g.players[0].res.YP=10; r.g.round=1; r.g.scenario.objectives=[]; await r.g.trigger('endOfCommand',0);
  assert.strictEqual(r.g.players[0].votann.mode,'Fortify Takeover','cambio a Fortify'); assert.strictEqual(r.g.players[0].res.YP,7,'gasta 3 YP');
  console.log('oathband OK');
})().catch(x=>{console.error(x);process.exit(1)});
