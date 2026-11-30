const assert=require('assert'); const {Game,strat,U}=require('../index'); const R=require('../roster'); const db=R.loadDB();
(async()=>{
  const names=db.filter(d=>(d.rules.abilities||[]).some(a=>/^while this model is leading a unit, models in that unit have the \[ ?feel no pain \d\+ ?\] ability\.?$/i.test(a.text.trim()))).map(d=>d.name);
  assert(names.length,'hay fichas de líder con FNP');
  const a=R.makeUnit(db,names[0],{owner:0}); a.models.forEach((m,i)=>{m.x=10;m.y=8+i*1.3});
  const b=R.makeUnit(db,'Intercessor Squad',{owner:1,count:5}); b.models.forEach((m,i)=>{m.x=30;m.y=8+i*1.3});
  const g=new Game({units:[a,b],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:strat.core,notify:async()=>{},ask:async(k,p,pl,d)=>d?d():null});
  const rep=require('../unitabil').install(g);
  console.log('instaladas',rep.installed.length,'omitidas',rep.skipped.length);
  assert(rep.installed.some(x=>x[0]===names[0]),'la habilidad de '+names[0]+' queda instalada');
  const fnp=(g.activeEffects||[]).filter(e=>e.source==='datasheet'&&e.target===a).flatMap(e=>e.ops).some(o=>o.k==='unit.fnp');
  assert(fnp,'FNP del líder instalado'); console.log('unitabil OK');
})().catch(e=>{console.error(e);process.exit(1)});
