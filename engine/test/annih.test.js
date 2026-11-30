const assert=require('assert'); const {Game}=require('../index'); const R=require('../roster'); const U=require('../unit');
(async()=>{
  const db=R.loadDB(); const D=Array.isArray(db)?db:Object.values(db); let fo,am; for(const u of D){try{const x=R.makeUnit(db,u.name,{owner:0,count:1});const k=U.unitKeywords(x); if(!fo&&k.has('FLAYED ONES'))fo=u.name; if(!am&&k.has('ADEPTUS MECHANICUS')&&k.has('INFANTRY'))am=u.name;}catch(e){}}
  assert(fo&&am,'unidades'); const a=R.makeUnit(db,fo,{owner:0,count:1}), m=R.makeUnit(db,am,{owner:0,count:1}), e=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1,count:5}); for(const u of [a,m,e]) u.location='battlefield';
  const g=new Game({units:[a,m,e],scenario:{areas:[],objectives:[{id:7,x:30,y:20}],board:{w:60,h:44}},seed:5,stratagems:[]}); g.notify=async()=>{}; g.askFn=async(k,p,pl,d)=>d();
  g.players[0].detachment='Annihilation Legion'; require('../detrules').install(g); await g.trigger('startOfBattle'); assert(a.flags.rrCharge&&a.flags.chargeBelowHalfBonus===1,'flags carga');
  const g2=new Game({units:[m,e],scenario:{areas:[],objectives:[{id:7,x:30,y:20}],board:{w:60,h:44}},seed:5,stratagems:[]}); g2.notify=async()=>{}; g2.askFn=async(k,p,pl,d)=>d();
  g2.players[0].detachment='Explorator Maniple'; require('../detrules').install(g2); await g2.trigger('startOfBattle'); await g2.trigger('startOfCommand',0); assert(g2.players[0].acquisition.obj,'objetivo');
  console.log('annih OK',fo,am);
})().catch(x=>{console.error(x);process.exit(1)});
