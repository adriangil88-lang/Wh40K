const assert=require('assert'); const {Game}=require('../index'); const R=require('../roster');
(async()=>{ const db=R.loadDB();
  const names=['BANNERNOB','BIG TRAKK','BOSS ZAGSTRUK','GROT MEGA-TANK','GUNWAGON','KAPTIN BADRUKK','MAD DOK GROTSNIK','MEKBOY WORKSHOP','NAZDREG','RUKKATRUKK SQUIGBUGGIES','RUNTHERD'];
  const us=names.map(n=>R.makeUnit(db,n,{owner:0,count:1})); const e=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1,count:5});
  us.forEach(u=>assert(u.models.length>=1&&u.sheet.rules.abilities));
  const g=new Game({units:[...us,e],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:2,stratagems:[]}); g.notify=async()=>{};
  require('../unitabil').install(g);
  assert(us[1].sheet.equipped.includes('transport capacity of 12')); assert.strictEqual(us[8].sheet.leads[0],'MEGANOBZ');
  console.log('lote75 OK'); })().catch(x=>{console.error(x.stack||x.message);process.exit(1)});
