const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{
const u=R.makeUnit(db,'GRETCHIN',{owner:0});
const g=new Game({units:[u],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};UA.install(g);await g.trigger('startOfBattle');
g.active=0;g.phase='movement';await g.trigger('endOfPhase');
console.log('lote373 ok');})().catch(e=>{console.error(e);process.exit(1)});
