const assert=require('assert'); const {Game}=require('../index'); const R=require('../roster'); const U=require('../unit');
(async()=>{ const db=R.loadDB(); const mk=(n,o,c)=>R.makeUnit(db,n,{owner:o,count:c});
  const a=mk('FLESH HOUNDS',0,5), b=mk('INTERCESSOR SQUAD',1,5);
  const g=new Game({units:[a,b],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:5,stratagems:[]});
  g.notify=async()=>{}; g.units.forEach(x=>x.location='battlefield'); g.askFn=async(k,p,pl,x)=>k==='useUnitAbility'?true:x();
  U.alive(a).forEach(m=>{m.x=5;m.y=5;}); U.alive(b).forEach(m=>{m.x=50;m.y=40;});
  require('../unitabil').install(g); await g.trigger('endOfTurn',1);
  assert.strictEqual(a.location,'reserves','pasa a reservas');
  console.log('lote69 OK'); })().catch(x=>{console.error(x.message);process.exit(1)});
