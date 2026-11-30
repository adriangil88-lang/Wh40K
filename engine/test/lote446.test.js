const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{
const yn=R.makeUnit(db,'THE YNCARNE',{owner:0}),wb=R.makeUnit(db,'WRAITHBLADES',{owner:0}),en=R.makeUnit(db,'WRAITHBLADES',{owner:1});
yn.models[0].x=5;yn.models[0].y=5;wb.models.forEach((m,j)=>{m.x=30+j;m.y=20});en.models.forEach((m,j)=>{m.x=50+j;m.y=30});
[yn,wb,en].forEach(u=>{u.location='battlefield';u.models.forEach(m=>m.onBattlefield=true)});
const g=new Game({units:[yn,wb,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>d();UA.install(g);
g.active=1;g.turn=2;wb.models.forEach(m=>{m.destroyed=true;m.wounds=0;m.onBattlefield=false});
await g.trigger('unitDestroyed',wb);const m=yn.models[0];console.log('pos',m.x,m.y);
assert(Math.hypot(m.x-wb.models[wb.models.length-1].x,m.y-20)<8,'cerca del lugar');
console.log('lote446 ok');})().catch(x=>{console.error(x);process.exit(1)});
