const assert=require('assert'); const {Game}=require('../index'); const R=require('../roster'); const U=require('../unit');
(async()=>{
  const db=R.loadDB(); const w=R.makeUnit(db,'TYRANID WARRIORS WITH MELEE BIO-WEAPONS',{owner:0,count:3}), e=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1,count:5}); for(const u of [w,e]) u.location='battlefield';
  const g=new Game({units:[w,e],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:5,stratagems:[]}); g.players[0].detachment='Warrior Bioform Onslaught'; g.notify=async()=>{}; g.askFn=async(k,p,pl,d)=>d();
  require('../detrules').install(g); await g.trigger('startOfBattle');
  assert(U.unitKeywords(w).has('BATTLELINE')&&U.unitKeywords(w).has('TYRANID WARRIORS'),'keywords'); assert(w.models.every(m=>m.prof.InSv===5),'inv 5+');
  console.log('bioform OK');
})().catch(x=>{console.error(x);process.exit(1)});
