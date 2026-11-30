const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{
const s=R.makeUnit(db,'SHOKKJUMP DRAGSTA',{owner:0}),e=R.makeUnit(db,'BOYZ',{owner:1});
s.location='battlefield';e.location='battlefield';s.models.forEach((m,j)=>{m.x=10+j*3;m.y=10;m.onBattlefield=true});e.models.forEach((m,j)=>{m.x=40+j;m.y=30;m.onBattlefield=true});
const g=new Game({units:[s,e],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};UA.install(g);await g.trigger('startOfBattle');
let asked=0;g.ask=async(q,p,o,d)=>{if(q==='setUpUnit'){asked++;return {models:s.models.map((m,j)=>({id:m.id,x:20+j*3,y:12,rot:0}))};}return d();};
await g.trigger('unitAdvancing',s,0);assert(s._advReplaced,'Shokk Tunnel sustituye el avance');assert.strictEqual(asked,1);assert.strictEqual(Math.round(s.models[0].x),20,'recolocado');
console.log('lote389 ok');})().catch(e=>{console.error(e);process.exit(1)});
