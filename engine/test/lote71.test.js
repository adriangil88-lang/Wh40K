const assert=require('assert'); const {Game}=require('../index'); const R=require('../roster'); const U=require('../unit');
(async()=>{ const db=R.loadDB(); const mk=(n,o,c)=>R.makeUnit(db,n,{owner:o,count:c});
  const a=mk('CHAOS LORD ON PALANQUIN OF NURGLE',0,1), b=mk('INTERCESSOR SQUAD',1,5);
  const g=new Game({units:[a,b],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:5,stratagems:[]});
  g.notify=async()=>{}; g.units.forEach(x=>x.location='battlefield'); g.askFn=async(k,p,pl,x)=>x(); require('../unitabil').install(g);
  const m=a.models[0]; m.wounds=Math.max(1,m.prof.W-5); const w0=m.wounds; await g.trigger('startOfCommand',0); assert(m.wounds>w0,'regenera D3');
  console.log('lote71 OK'); })().catch(x=>{console.error(x.message);process.exit(1)});
