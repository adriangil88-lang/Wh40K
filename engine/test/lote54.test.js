const assert=require('assert'); const {Game}=require('../index'); const R=require('../roster'); const U=require('../unit');
(async()=>{ const db=R.loadDB(); const mk=(n,o,c)=>R.makeUnit(db,n,{owner:o,count:c});
  const a=mk('LICTOR',0,1), b=mk('INTERCESSOR SQUAD',1,5), ch=mk('CAPTAIN IN TERMINATOR ARMOUR',1,1);
  const g=new Game({units:[a,b,ch],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:5,stratagems:[]});
  g.notify=async()=>{}; g.units.forEach(x=>x.location='battlefield'); require('../unitabil').install(g);
  assert((g.unitAbilReport.installed||[]).some(x=>/evento/.test(x[1])),'evento instalado');
  const cp=g.players[0].cp; g.curAttacker=a; const m=U.alive(ch)[0]; m.destroyed=true; await g.trigger('modelDestroyed',m);
  assert.strictEqual(g.players[0].cp,cp+1,'+1CP');
  console.log('lote54 OK'); })().catch(x=>{console.error(x.message);process.exit(1)});
