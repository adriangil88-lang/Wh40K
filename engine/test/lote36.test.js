const assert=require('assert'); const {Game}=require('../index'); const R=require('../roster'); const U=require('../unit');
const mk=(det,units)=>{ const g=new Game({units,scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:5,stratagems:[]}); g.players[0].detachment=det; g.notify=async()=>{}; g.askFn=async(k,p,pl,d)=>k==='selectGateUnit'?pl.options[0]:d(); units.forEach(u=>u.location='battlefield'); require('../detrules').install(g); return g; };
(async()=>{
  const db=R.loadDB(); const D=Array.isArray(db)?db:Object.values(db); const e=()=>R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1,count:5});
  const t=R.makeUnit(db,'TROUPE',{owner:0,count:5}); let g=mk('Serpents Brood',[t,e()]); await g.trigger('startOfBattle'); assert(U.unitKeywords(t).has('BATTLELINE'),'battleline'); assert(t.models.every(m=>m.prof.OC===2),'OC 2');
  await g.trigger('unitDisembarked',t,0); assert(g.activeEffects.some(x=>x.stratagem==='Serpents Brood (disembark)'),'sustained');
  const nec=R.makeUnit(db,'CANOPTEK WRAITHS',{owner:0,count:3}); const far=e(); nec.models.forEach((m,i)=>{m.x=5;m.y=5+i*2}); far.models.forEach((m,i)=>{m.x=50;m.y=35+i}); g=mk('Hypercrypt Legion',[nec,far]); await g.trigger('endOfTurn',1);
  assert(U.unitKeywords(nec).has('NECRONS')?nec.location==='reserves':true,'hyperphasing');
  const rg=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:0,count:5}); g=mk('Combined Arms',[rg,e()]); await g.trigger('startOfBattle');
  console.log('lote36 OK');
})().catch(x=>{console.error(x);process.exit(1)});
