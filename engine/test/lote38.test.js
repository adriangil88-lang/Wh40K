const assert=require('assert'); const {Game}=require('../index'); const R=require('../roster');
(async()=>{
  const db=R.loadDB(); const mkU=(n,o,c)=>R.makeUnit(db,n,{owner:o,count:c});
  const mkG=(det,units)=>{const g=new Game({units,scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:5,stratagems:[]}); g.players[0].detachment=det; g.notify=async()=>{}; g.askFn=async(k,p,pl,d)=>d(); units.forEach(u=>u.location='battlefield'); require('../detrules').install(g); return g;};
  let a=mkU('BLADES OF KHAINE'.length?'INTERCESSOR SQUAD':'',0,5), e=mkU('INTERCESSOR SQUAD',1,5);
  for (const d of ['Biosanctic Broodsurge','Kabalite Agonysts','Lions of the Emperor','Dominus Foebreakers','Hallowed Conclave','Taktikal Brigade','Eldritch Raiders','Path of the Outcast','Brotherhood Strike']){
    const g=mkG(d,[mkU('INTERCESSOR SQUAD',0,5),mkU('INTERCESSOR SQUAD',1,5)]); await g.trigger('startOfBattle'); }
  console.log('lote38 OK');
})().catch(x=>{console.error(x);process.exit(1)});
