const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{
const d=R.makeUnit(db,'DOMINION SQUAD',{owner:0}),e=R.makeUnit(db,'BOYZ',{owner:1});
[d,e].forEach(u=>{u.location='battlefield';u.models.forEach((m,j)=>{m.x=10+j;m.y=(u===e?18:5);m.onBattlefield=true})});
const g=new Game({units:[d,e],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,df)=>df();UA.install(g);await g.trigger('startOfBattle');
let moved=0;g.runMove=async()=>{moved++;return true;};g.active=1;g.phase='movement';
await g.trigger('unitMoved',e,'normal');assert(moved===0,'a >8" no reacciona');
e.models.forEach((m,j)=>{m.y=11});await g.trigger('unitMoved',e,'normal');assert(moved===1,'reacciona a <=8"');
console.log('lote403 ok');})().catch(e=>{console.error(e);process.exit(1)});
