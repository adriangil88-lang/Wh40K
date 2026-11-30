const assert=require('assert'); const {Game}=require('../index'); const R=require('../roster'); const U=require('../unit');
(async()=>{ const db=R.loadDB(); const mk=(n,o,c)=>R.makeUnit(db,n,{owner:o,count:c});
  const a=mk('REAVERS',0,6), b=mk('INTERCESSOR SQUAD',1,5);
  const g=new Game({units:[a,b],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:5,stratagems:[]});
  g.notify=async()=>{}; g.units.forEach(x=>x.location='battlefield'); g.askFn=async(k,p,pl,x)=>x(); require('../unitabil').install(g);
  assert((g.unitAbilReport.installed||[]).some(x=>x[0]===a.name&&/evento/.test(x[1])),'evento instalado: '+JSON.stringify(g.unitAbilReport.skipped.filter(x=>x[0]===a.name).slice(0,3)));
  a.flags.movedOver=[b]; await g.trigger('unitMoved',a,'normal'); await g.flushDestroyed();
  console.log('lote60 OK'); })().catch(x=>{console.error(x.message);process.exit(1)});
