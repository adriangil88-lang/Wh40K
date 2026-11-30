const assert=require('assert'); const {Game}=require('../index'); const R=require('../roster');
(async()=>{
  const db=R.loadDB(); const mkU=(n,o,c)=>R.makeUnit(db,n,{owner:o,count:c});
  const mkG=(det,units)=>{const g=new Game({units,scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:5,stratagems:[]}); g.players[0].detachment=det; g.notify=async()=>{}; g.askFn=async(k,p,pl,d)=>d(); units.forEach(u=>u.location='battlefield'); require('../detrules').install(g); return g;};
  for (const [d,n] of [['Montka','BREACHER TEAM'],['Kauyon','BREACHER TEAM'],['Eradication Cohort','SICARIAN RUSTSTALKERS']]) { const u=mkU(n,0,5); const g=mkG(d,[u,mkU('INTERCESSOR SQUAD',1,5)]); await g.trigger('startOfBattle'); assert((g.activeEffects||[]).some(e=>e.target===u),d); }
  console.log('lote39 OK');
})().catch(x=>{console.error(x);process.exit(1)});
