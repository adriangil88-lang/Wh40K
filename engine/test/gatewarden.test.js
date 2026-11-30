const assert=require('assert'); const {Game}=require('../index'); const R=require('../roster'); const U=require('../unit');
(async()=>{
  const db=R.loadDB(); const k=R.makeUnit(db,'ARMIGER HELVERIN',{owner:0,count:1}); const e=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1,count:5});
  for(const u of [k,e]) u.location='battlefield';
  k.models[0].x=20;k.models[0].y=22; const kws=U.unitKeywords(k); 
  const g=new Game({units:[k,e],scenario:{areas:[],objectives:[{id:1,x:10,y:22},{id:2,x:30,y:22},{id:3,x:20,y:5}],board:{w:60,h:44}},seed:5,stratagems:[]});
  g.players[0].detachment='Gate Warden Lance'; const notes=[]; g.notify=async m=>notes.push(m); g.askFn=async(kk,p,pl,d)=>d();
  require('../detrules').install(g); g.round=1; await g.trigger('startOfRound');
  assert(g.players[0].foundations.objs,'fundaciones');
  assert(g.players[0].foundations.unitOnLine(k),'en línea');
  if(kws.has('IMPERIAL KNIGHTS')){ await g.trigger('unitSelectedToShoot',k,0); assert(notes.some(n=>/Against the Horde/.test(n)),'Against the Horde'); }
  k.models[0].y=30; assert(!g.players[0].foundations.unitOnLine(k),'fuera de línea');
  console.log('gatewarden OK', kws.has('IMPERIAL KNIGHTS'));
})().catch(x=>{console.error(x);process.exit(1)});
