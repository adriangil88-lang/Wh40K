const assert=require('assert'); const {Game}=require('../index'); const R=require('../roster'); const U=require('../unit');
(async()=>{
  const db=R.loadDB(); const t=R.makeUnit(db,'TRYGON',{owner:0,count:1}), e=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1,count:5});
  for(const u of [t,e]) u.location='battlefield'; t.models[0].x=20;t.models[0].y=20; e.models.forEach((m,i)=>{m.x=40;m.y=10+i});
  const g=new Game({units:[t,e],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:5,stratagems:[]});
  g.players[0].detachment='Subterranean Assault'; const notes=[]; g.notify=async m=>notes.push(m); g.askFn=async(k,p,pl,d)=>d();
  require('../detrules').install(g); await g.trigger('startOfBattle'); assert(U.unitKeywords(t).has('BURROWER'),'BURROWER');
  await g.trigger('unitSetUp',t,0); assert.strictEqual(g.players[0].tunnels.length,1,'marcador');
  const opts={}; g.askFn=async(k,p,pl,d)=>k==='useTunnelIngress'?true:d(); await g.trigger('beforeIngress',t,0,opts); assert(opts.each,'restricción de túnel');
  assert(opts.each(t.models[0])===null,'dentro de 9"'); const far={x:50,y:40,r:1}; assert(opts.each(far),'fuera de 9"');
  e.models.forEach(m=>{m.x=21;m.y=21}); await g.trigger('unitMoved',e,'normal'); assert.strictEqual(g.players[0].tunnels.length,0,'marcador eliminado');
  console.log('tunnel OK');
})().catch(x=>{console.error(x);process.exit(1)});
