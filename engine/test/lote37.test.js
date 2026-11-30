const assert=require('assert'); const {Game}=require('../index'); const R=require('../roster'); const U=require('../unit');
const mk=(det,units,ask)=>{ const g=new Game({units,scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:5,stratagems:[]}); g.players[0].detachment=det; g.notify=async()=>{}; g.askFn=async(k,p,pl,d)=>ask?ask(k,p,pl,d):d(); units.forEach(u=>u.location='battlefield'); require('../detrules').install(g); return g; };
(async()=>{
  const db=R.loadDB(); const e=()=>R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1,count:5});
  const t=R.makeUnit(db,'HIVE GUARD',{owner:0,count:3}); let g=mk('Invasion Fleet',[t,e()],(k,p,pl,d)=>k==='chooseAbilityOption'?'Hive Predators':d()); g.round=1; await g.trigger('startOfRound'); assert(g.activeEffects.some(x=>x.stratagem==='Hive Predators'&&x.target===t),'adaptación');
  const v=R.makeUnit(db,'BROKHYR THUNDERKYN',{owner:0,count:3}); g=mk('Hearthfyre Arsenal',[v,e()],(k,p,pl,d)=>k==='useYpReroll'?true:d()); g.players[0].res={YP:2}; await g.trigger('unitSelectedToShoot',v,0); assert.strictEqual(g.players[0].res.YP,1,'gasta 1 YP'); assert(g.activeEffects.some(x=>x.stratagem==='Optimal Application'),'rr'); await g.trigger('endOfPhase','shooting',0);
  const A=require('../attack'); assert(A,'attack ok');
  console.log('lote37 OK');
})().catch(x=>{console.error(x);process.exit(1)});
