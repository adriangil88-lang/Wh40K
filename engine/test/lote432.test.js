const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{
const ie=R.makeUnit(db,'INFERNAL ENRAPTURESS',{owner:0}),wb=R.makeUnit(db,'WRAITHBLADES',{owner:1});
[ie,wb].forEach((u,i)=>{u.location='battlefield';u.models.forEach((m,j)=>{m.x=10+j+i*3;m.y=10;m.onBattlefield=true})});
const g=new Game({units:[ie,wb],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>d();UA.install(g);
assert.strictEqual(wb.flags.lingerOnDeath,3);assert(wb.flags.lingerMeleeOnly);
console.log('lote432 ok');})().catch(x=>{console.error(x);process.exit(1)});
