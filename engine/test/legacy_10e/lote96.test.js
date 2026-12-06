const assert=require('assert'); const {Game}=require('../index'); const R=require('../roster'); const UA=require('../unitabil'); const U=require('../unit');
(async()=>{ const db=R.loadDB(); const want=[['WATCH MASTER','Strategic Knowledge'],['MURDERFANG','Bestial Fury'],['TECH-PRIEST MANIPULUS','Defend The Divine Work'],['TECHMARINE','Techmarine'],['LION EL JONSON','Dark Angels Bodyguard'],['BONESINGER','Bonesinger'],['DAMNED LEGIONNAIRES','Grim Spectres']];
  for(const [n,ab] of want){ const a=R.makeUnit(db,n,{owner:0}); const g=new Game({units:[a],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:2,stratagems:[]}); g.notify=async()=>{}; UA.install(g);
    assert(g.unitAbilReport.installed.some(x=>x[1].startsWith(ab)),n+'::'+ab+' instalada'); }
  console.log('lote96 OK'); })().catch(x=>{console.error(x.stack||x.message);process.exit(1)});
