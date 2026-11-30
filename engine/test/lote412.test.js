const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{
const s=R.makeUnit(db,'SEKHETAR ROBOTS',{owner:0}),e=R.makeUnit(db,'BOYZ',{owner:1});
[s,e].forEach(u=>{u.location='battlefield';u.models.forEach((m,j)=>{m.x=10+j;m.y=(u===s?5:30);m.onBattlefield=true})});
const g=new Game({units:[s,e],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>d();UA.install(g);await g.trigger('startOfBattle');
g.turn=1;const f=g.cpReducers[0];const r1=await f({name:'FIRE OVERWATCH'},s,0,1);const r2=await f({name:'FIRE OVERWATCH'},s,0,1);const r3=await f({name:'SMOKESCREEN'},s,0,1);
assert(r1===1&&r2===0&&r3===0,'1 vez por turno y solo esos estratagemas');
console.log('lote412 ok');})().catch(e=>{console.error(e);process.exit(1)});
