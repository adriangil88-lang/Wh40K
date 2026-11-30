const assert=require('assert'); const {Game}=require('../index'); const R=require('../roster'); const U=require('../unit');
(async()=>{
  const db=R.loadDB(); const n=R.makeUnit(db,'CANOPTEK WRAITHS',{owner:0,count:3}), e=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1,count:5});
  for(const u of [n,e]) u.location='battlefield';
  const g=new Game({units:[n,e],scenario:{areas:[],objectives:[{id:1,x:30,y:22},{id:2,x:31,y:20}],board:{w:60,h:44}},seed:5,stratagems:[]});
  g.players[0].detachment='Canoptek Court'; const notes=[]; g.notify=async m=>notes.push(m); g.askFn=async(k,p,pl,d)=>d();
  // zonas simuladas: mi zona x<10, la rival x>50 (coordenadas de página: x=y_motor)
  g.areaPred=(kind,p)=>kind==='zone'?(p===0?(x,y)=>y<10:(x,y)=>y>50):null;
  require('../detrules').install(g); await g.trigger('startOfBattle');
  assert(g.activeEffects&&g.activeEffects.some(x=>x.stratagem==='Canoptek Court'),'efecto');
  n.models.forEach((m,i)=>{m.x=5;m.y=20+i*1.5}); assert(g.players[0].areaWholly(n),'dentro de mi zona');
  n.models.forEach(m=>m.x=30); assert(!g.players[0].areaWholly(n),'fuera');
  g.scenario.objectives.forEach(o=>o.controller=0); await g.trigger('startOfShooting');
  assert(g.players[0].areaFx.nml,'tierra de nadie'); assert(g.players[0].areaWholly(n),'ahora dentro');
  await g.trigger('endOfPhase','shooting',0); assert(!g.players[0].areaFx.nml);
  console.log('areafx OK');
})().catch(x=>{console.error(x);process.exit(1)});
