const assert=require('assert'); const {Game}=require('../index'); const R=require('../roster'); const U=require('../unit');
(async()=>{
  const db=R.loadDB(); const a=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:0,count:5}), e=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1,count:5});
  for(const u of [a,e]) u.location='battlefield';
  const g=new Game({units:[a,e],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:5,stratagems:[]});
  g.players[0].detachment='Rad-Zone Corps'; const notes=[]; g.notify=async m=>notes.push(m); g.askFn=async(k,p,pl,d)=>d();
  g.unitWithin=()=>true; g.areaPred=()=>null; g.dice.d6=()=>6; g.dice.expr=()=>2;
  require('../detrules').install(g); g.round=1;
  const w0=U.alive(e).reduce((s,m)=>s+m.wounds,0);
  await g.trigger('startOfRound'); assert(notes.some(n=>/Rad-bombardment/.test(n)),'bombardment'); 
  const w1=U.alive(e).reduce((s,m)=>s+m.wounds,0); assert(w1<w0,'heridas mortales');
  g.round=2; notes.length=0; await g.trigger('startOfCommand',0); assert(notes.some(n=>/Fallout/.test(n)),'fallout');
  console.log('radzone OK');
})().catch(x=>{console.error(x);process.exit(1)});
