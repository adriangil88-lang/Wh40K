const assert=require('assert'); const {Game}=require('../index'); const R=require('../roster'); const U=require('../unit'); const E=require('../effects');
(async()=>{ const db=R.loadDB(); const mk=(n,o,c)=>R.makeUnit(db,n,{owner:o,count:c});
  const a=mk('KHÂRN THE BETRAYER',0,1), b=mk('INTERCESSOR SQUAD',1,5);
  const g=new Game({units:[a,b],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:5,stratagems:[]});
  const msgs=[]; g.notify=async(t)=>{msgs.push(t)}; g.units.forEach(x=>x.location='battlefield'); g.askFn=async(k,p,pl,x)=>x();
  U.alive(a).forEach(m=>{m.x=10;m.y=10;}); U.alive(b).forEach(m=>{m.x=40;m.y=30;});
  require('../unitabil').install(g);
  const m=a.models[0]; m.destroyed=true; m.wounds=0; await g.trigger('modelDestroyed',m);
  assert((g.endPhaseGains||[]).some(x=>x.revive===m&&x.th===2),'revive programado');
  for(let i=0;i<30&&m.destroyed;i++){ m.destroyed=true; (g.endPhaseGains||(g.endPhaseGains=[])).push({revive:m,unit:a,player:0,name:'x',th:2,wounds:3}); await E.processEndGains(g); }
  assert(!m.destroyed&&m.wounds<=3,'modelo vuelve con ≤3 heridas');
  console.log('lote70 OK'); })().catch(x=>{console.error(x.message);process.exit(1)});
