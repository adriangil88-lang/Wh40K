const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{
const d=R.makeUnit(db,'DEVASTATOR SQUAD',{owner:0});
const g=new Game({units:[d],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};UA.install(g);await g.trigger('startOfBattle');
const c=(g.sixChangers||[]).find(x=>x.name==='Armorium Cherub');assert(c&&c.per==='battle'&&c.kinds.length===1&&c.kinds[0]==='hit','sixChanger de impactar 1/batalla');
console.log('lote386 ok');})().catch(e=>{console.error(e);process.exit(1)});
