const assert=require('assert'); const {Game}=require('../index'); const R=require('../roster'); const U=require('../unit');
(async()=>{
  const db=R.loadDB(); const D=Array.isArray(db)?db:Object.values(db);
  const name=(D.find(u=>(u.keywords||[]).some(k=>/VEHICLE/i.test(k))&&(u.faction_keywords||[]).some(k=>/CUSTODES/i.test(k)))||{}).name; assert(name,'vehículo custodes');
  const a=R.makeUnit(db,name,{owner:0,count:1}), e=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1,count:5}); for(const u of [a,e]) u.location='battlefield';
  const g=new Game({units:[a,e],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:5,stratagems:[]});
  g.players[0].detachment='Solar Spearhead'; g.notify=async()=>{}; g.askFn=async(k,p,pl,d)=>d();
  require('../detrules').install(g); await g.trigger('startOfBattle'); const oc0=a.models[0].prof.OC; await g.trigger('startOfCommand',0);
  assert.strictEqual(a.models[0].prof.OC,oc0+2,'OC+2 a Starting Strength');
  a.models[0].wounds-=1; await g.trigger('startOfMovement',0); assert.strictEqual(a.models[0].prof.OC,oc0,'sin OC al bajar');
  assert(g.activeEffects.some(x=>x.stratagem==='Auric Armour'),'rr');
  console.log('solar OK',name);
})().catch(x=>{console.error(x);process.exit(1)});
