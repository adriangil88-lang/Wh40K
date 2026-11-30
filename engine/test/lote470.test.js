const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{
const wb=R.makeUnit(db,'WARBOSS ON WARBIKE',{owner:0});
const g=new Game({units:[wb],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>d();UA.install(g);
console.log('lote470 ok');})().catch(x=>{console.error(x);process.exit(1)});
