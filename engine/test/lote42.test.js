const assert=require('assert'); const {Game}=require('../index'); const R=require('../roster');
(async()=>{
  const db=R.loadDB(); const mkU=(n,o,c)=>R.makeUnit(db,n,{owner:o,count:c});
  for (const [d,n] of [['Grizzled Company','CADIAN SHOCK TROOPS'],['Throne Bonded Outriders','ARMIGER HELVERIN']]) { let u; try{u=mkU(n,0,5);}catch(e){u=mkU(n,0,1);}
    const g=new Game({units:[u,mkU('INTERCESSOR SQUAD',1,5)],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:5,stratagems:[]}); g.players[0].detachment=d; g.notify=async()=>{}; g.askFn=async(k,p,pl,x)=>x(); g.units.forEach(x=>x.location='battlefield'); require('../detrules').install(g); await g.trigger('startOfBattle'); console.log(d,(g.activeEffects||[]).filter(e=>e.target===u).length, JSON.stringify(g.players[0].orderExt||{})); }
  console.log('lote42 OK');
})().catch(x=>{console.error(x.message);process.exit(1)});
