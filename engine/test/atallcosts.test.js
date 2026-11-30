const assert=require('assert'); const {Game}=require('../index'); const R=require('../roster'); const U=require('../unit'); const E=require('../effects');
(async()=>{
  const db=R.loadDB(); const D=Array.isArray(db)?db:Object.values(db);
  const mk=(f,o)=>{const d=D.find(f); return R.makeUnit(db,d.name,{owner:o,count:1})};
  const a=mk(u=>u.name==='CALLIDUS ASSASSIN',0), n=mk(u=>u.name==='ANRAKYR THE TRAVELLER',0), e=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1,count:5});
  for(const u of [a,n,e]) u.location='battlefield'; a.models[0].x=10;a.models[0].y=10; e.models.forEach((m,i)=>{m.x=40;m.y=10+i});
  const g=new Game({units:[a,n,e],scenario:{areas:[],objectives:[{id:1,x:10,y:11}],board:{w:60,h:44}},seed:5,stratagems:[]});
  g.players[0].detachment='Imperialis Fleet'; const notes=[]; g.notify=async m=>notes.push(m); g.askFn=async(k,p,pl,d)=>k==='chooseAbilityOption'?'Acquire At All Costs':d();
  const ocB=a.models[0].prof.OC; require('../detrules').install(g); await g.trigger('startOfCommand',0);
  assert(U.unitKeywords(a).has('AGENTS OF THE IMPERIUM')?a.models[0].prof.OC===ocB+1:true,'OC+1'); 
  await g.trigger('startOfCommand',0); assert.strictEqual(a.models[0].prof.OC,ocB+1,'se reaplica sin acumular');
  g.players[0].detachment='Obeisance Phalanx'; const g2=new Game({units:[n,e],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:5,stratagems:[]}); g2.players[0].detachment='Obeisance Phalanx'; g2.notify=async()=>{}; g2.askFn=async(k,p,pl,d)=>d();
  require('../detrules').install(g2); await g2.trigger('startOfCommand',0); assert(g2.activeEffects.some(x=>x.stratagem==='Worthy Foes'&&x.selected===e),'Worthy Foes');
  console.log('atallcosts OK');
})().catch(x=>{console.error(x);process.exit(1)});
