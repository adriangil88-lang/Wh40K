const assert=require('assert'); const {Game}=require('../index'); const R=require('../roster'); const UA=require('../unitabil'); const U=require('../unit'); const S=require('../strat');
(async()=>{ const db=R.loadDB(); const ds=db.filter(x=>(x.rules.abilities||[]).some(a=>a.name==='Teleport Homer')&&x.profiles); console.log(ds.map(d=>d.name).join(', '));
  let ok=0; for(const d of ds){ const a=R.makeUnit(db,d.name,{owner:0}); const e=R.makeUnit(db,'BOYZ',{owner:1,count:10}); const g=new Game({units:[a,e],scenario:{areas:[],objectives:[],board:{w:60,h:44},deployment:[null,null]},seed:2,stratagems:[]}); g.notify=async()=>{}; UA.install(g); if(g.unitAbilReport.installed.some(x=>x[1].startsWith('Teleport Homer')))ok++; }
  assert.strictEqual(ok,ds.length,'todas instaladas'); 
  const d=ds[0], a=R.makeUnit(db,d.name,{owner:0}), e=R.makeUnit(db,'BOYZ',{owner:1,count:10}); const g=new Game({units:[a,e],scenario:{areas:[],objectives:[],board:{w:60,h:44},deployment:[null,null]},seed:2,stratagems:[]}); g.notify=async()=>{}; g.units.forEach(x=>x.location='battlefield'); UA.install(g);
  g.askFn=async(k,p,pl,x)=>k==='placeHomerToken'?{x:30,y:20}:(k==='useUnitAbility'?true:x()); await g.trigger('startOfBattle'); assert(a.flags.homer,'ficha colocada'); console.log(JSON.stringify(a.flags.homer));
  U.alive(e).forEach(m=>{m.x=30.5;m.y=20;m.onBattlefield=true}); await g.trigger('unitMoved',e,'normal'); assert(!a.flags.homer,'ficha retirada por enemigo a 1"');
  console.log('lote93 OK'); })().catch(x=>{console.error(x.stack||x.message);process.exit(1)});
