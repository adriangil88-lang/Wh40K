const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{
const bs=R.makeUnit(db,'THE BLUE SCRIBES',{owner:0});bs.location='battlefield';bs.models.forEach((m,j)=>{m.x=10+j;m.y=10;m.onBattlefield=true});
const g=new Game({units:[bs],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>d();UA.install(g);
assert(g._psySyphon&&g._psySyphon.length===1&&g._psySyphon[0].unit===bs);
console.log('lote436 ok');})().catch(x=>{console.error(x);process.exit(1)});
