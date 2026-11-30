const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{
const el=R.makeUnit(db,'ELYSIAN DROP SENTINEL',{owner:0}),cp=R.makeUnit(db,'CAPTAIN IN PHOBOS ARMOUR',{owner:0});
const g=new Game({units:[el,cp],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>d();UA.install(g);
assert(el.flags.meteoricDescent===true,'meteoric');
assert(g.unitAbilReport.installed.some(x=>x[1]==='Master Of Deceit'||String(x[1]).startsWith('Master Of Deceit')),'MoD');
console.log('lote461 ok');})().catch(x=>{console.error(x);process.exit(1)});
