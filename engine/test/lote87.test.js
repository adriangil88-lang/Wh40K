const assert=require('assert'); const {Game}=require('../index'); const R=require('../roster'); const U=require('../unit'); const UA=require('../unitabil');
(async()=>{ const db=R.loadDB(); const d=db.find(x=>(x.rules.abilities||[]).some(a=>a.name==='Zealot'&&/once per battle/i.test(a.text))&&x.profiles);
  const a=R.makeUnit(db,d.name,{owner:0}), e=R.makeUnit(db,'BOYZ',{owner:1,count:10});
  const g=new Game({units:[a,e],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:2,stratagems:[]}); g.notify=async()=>{}; g.units.forEach(x=>x.location='battlefield');
  UA.install(g); assert(g.unitAbilReport.installed.some(x=>x[1].startsWith('Zealot')),'Zealot instalada ('+d.name+')');
  g.turn=1; g.phase='fight'; g.askFn=async(k,p,pl,x)=>k==='useOncePerBattle'?true:x(); await g.trigger('startOfFight',0);
  assert((g.activeEffects||[]).some(x=>x.stratagem==='Zealot'),'efecto Zealot aplicado');
  const n=g.activeEffects.length; await g.trigger('startOfFight',0); assert.strictEqual(g.activeEffects.length,n,'solo una vez por batalla');
  console.log('lote87 OK'); })().catch(x=>{console.error(x.stack||x.message);process.exit(1)});
