const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{
const sh=R.makeUnit(db,'SWOOPING HAWKS',{owner:0}),en=R.makeUnit(db,'WRAITHBLADES',{owner:1});
[sh,en].forEach((u,i)=>{u.location='battlefield';u.models.forEach((m,j)=>{m.x=10+j+i*5;m.y=10;m.onBattlefield=true})});
const g=new Game({units:[sh,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>d();UA.install(g);
g.active=0;g.phase='movement';g.turn=1;g.dice.d6=()=>6;const w0=en.models.reduce((s,m)=>s+(m.destroyed?0:m.wounds),0);
await g.trigger('unitMoved',sh,'normal');const w1=en.models.reduce((s,m)=>s+(m.destroyed?0:m.wounds),0);console.log('heridas',w0,w1);assert(w1<w0,'MW');
await g.trigger('unitMoved',sh,'normal');const w2=en.models.reduce((s,m)=>s+(m.destroyed?0:m.wounds),0);assert.strictEqual(w2,w1,'una vez por turno');
console.log('lote444 ok');})().catch(x=>{console.error(x);process.exit(1)});
