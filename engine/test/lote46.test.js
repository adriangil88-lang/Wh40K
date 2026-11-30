const assert=require('assert'); const {Game}=require('../index'); const R=require('../roster');
(async()=>{ const db=R.loadDB(); const u=R.makeUnit(db,'TECH-PRIEST DOMINUS',{owner:0,count:1}); const v=R.makeUnit(db,'LEMAN RUSS BATTLE TANK',{owner:1,count:1});
  const g=new Game({units:[u,v],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:5,stratagems:[]}); g.players[0].detachment='Lords of the Forge'; const msgs=[]; g.notify=async(m)=>{msgs.push(m)}; g.askFn=async(k,p,pl,x)=>k==='useBaffling'?true:x(); g.units.forEach(x=>x.location='battlefield'); require('../detrules').install(g);
  await g.trigger('startOfBattle'); const ef=(g.activeEffects||[]).filter(e=>e.target===u).length; await g.trigger('unitSelectedToShoot',u,0);
  console.log(ef, msgs.filter(m=>/Baffling/.test(m)).length); assert(msgs.some(m=>/Baffling/.test(m))); console.log('lote46 OK'); })().catch(x=>{console.error(x.message);process.exit(1)});
