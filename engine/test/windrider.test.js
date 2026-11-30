const assert=require('assert'); const {Game}=require('../index'); const R=require('../roster'); const U=require('../unit');
(async()=>{
  const db=R.loadDB(); const D=Array.isArray(db)?db:Object.values(db); const mk=n=>{try{return R.makeUnit(db,n,{owner:0,count:3})}catch(e){return null}};
  const w=mk('WINDRIDERS')||mk('SHINING SPEARS'); assert(w,'unidad'); const e=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1,count:5});
  for(const u of [w,e]) u.location='battlefield'; w.models.forEach((m,i)=>{m.x=10;m.y=10+i*2}); e.models.forEach((m,i)=>{m.x=40;m.y=10+i});
  const g=new Game({units:[w,e],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:5,stratagems:[]});
  g.players[0].detachment='Windrider Host'; const notes=[]; g.notify=async m=>notes.push(m); g.askFn=async(k,p,pl,d)=>k==='selectGateUnit'?pl.options[0]:d();
  require('../detrules').install(g); await g.trigger('startOfBattle');
  assert(w.flags.roundPlus1,'ronda+1'); assert(U.unitKeywords(w).has('BATTLELINE')||!U.unitKeywords(w).has('WINDRIDERS'),'battleline');
  await g.trigger('endOfTurn',1); assert.strictEqual(w.location,'reserves','vuelve a reservas'); g.round=1; assert(g.canIngress(w),'puede llegar en ronda 1');
  console.log('windrider OK');
})().catch(x=>{console.error(x);process.exit(1)});
