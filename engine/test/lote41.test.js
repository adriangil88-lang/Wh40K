const assert=require('assert'); const {Game}=require('../index'); const R=require('../roster');
(async()=>{
  const db=R.loadDB(); const t=R.makeUnit(db,'CHRONOMANCER',{owner:0,count:1}); const e=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1,count:5});
  const g=new Game({units:[t,e],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:5,stratagems:[]}); g.players[0].detachment='Cryptek Conclave'; g.notify=async()=>{}; g.askFn=async(k,p,pl,d)=>k==='chooseAbilityOption'?'HEAVY':d(); g.units.forEach(x=>x.location='battlefield'); require('../detrules').install(g);
  await g.trigger('unitSelectedToShoot',t,0); assert((g.activeEffects||[]).some(x=>x.stratagem==='Cryptek Arsenal'&&x.target===t)); await g.trigger('endOfPhase','shooting',0); console.log('lote41 OK');
})().catch(x=>{console.error(x);process.exit(1)});
