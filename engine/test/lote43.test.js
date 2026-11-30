const assert=require('assert'); const {Game}=require('../index'); const R=require('../roster');
(async()=>{ const db=R.loadDB(); const u=R.makeUnit(db,'STRIKING SCORPIONS',{owner:0,count:5}); const e=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1,count:5});
  const g=new Game({units:[u,e],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:5,stratagems:[]}); g.players[0].detachment='Warhost'; g.notify=async()=>{}; g.askFn=async(k,p,pl,x)=>x(); g.units.forEach(x=>x.location='battlefield');
  require('../detrules').install(g); require('../armyrules'); assert.strictEqual(g.players[0].bfExtra,1); console.log('lote43 OK'); })().catch(x=>{console.error(x.message);process.exit(1)});
