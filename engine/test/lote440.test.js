const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{
const bs=R.makeUnit(db,'BATTLE SANCTUM',{owner:0});bs.location='battlefield';
const g=new Game({units:[bs],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>d();UA.install(g);
assert(bs.flags.consecratedGround);console.log('lote440 ok');})().catch(x=>{console.error(x);process.exit(1)});
