const assert=require('assert'); const {Game}=require('../index'); const R=require('../roster'); const U=require('../unit');
(async()=>{
  const db=R.loadDB(); const c=R.makeUnit(db,'CADIAN CASTELLAN',{owner:0,count:1}), t=R.makeUnit(db,'CHIMERA',{owner:0,count:1}), e=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1,count:5});
  for(const u of [c,t,e]) u.location='battlefield';
  c.models[0].x=20;c.models[0].y=20; t.models[0].x=24;t.models[0].y=20; e.models.forEach((m,i)=>{m.x=30;m.y=18+i*1.2});
  const g=new Game({units:[c,t,e],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:5,stratagems:[]});
  g.players[0].detachment='Armoured Infantry'; const asked=[]; g.notify=async()=>{};
  g.askFn=async(k,p,pl,d)=>{ asked.push(k); if(k==='issueOrder') return 'On My Signal'; if(k==='useOnMySignal') return false; return d(); };
  require('../detrules').install(g); require('../armyrules').install(g); await g.trigger('startOfBattle'); await g.trigger('startOfCommand',0);
  assert(U.unitKeywords(t).has('ARMOURED SKIRMISHER'),'keyword'); assert(t.flags.onMySignal,'orden emitida');
  await g.trigger('unitMoved',e,'normal'); assert(asked.includes('useOnMySignal'),'reacción ofrecida');
  console.log('armoured OK');
})().catch(x=>{console.error(x);process.exit(1)});
