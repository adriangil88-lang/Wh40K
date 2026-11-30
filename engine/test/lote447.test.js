const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{
const tm=R.makeUnit(db,'TROUPE MASTER',{owner:0}),tr=R.makeUnit(db,'TROUPE',{owner:0});
[tm,tr].forEach((u,i)=>{u.location='battlefield';u.models.forEach((m,j)=>{m.x=10+j;m.y=10+i*5;m.onBattlefield=true})});
const g=new Game({units:[tm,tr],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>d();UA.install(g);g.attachUnits(tr,tm);
await g.trigger('startOfCommand',0);
const host=g.units.find(h=>(h.components||[]).some(c=>c.unit===tm))||tr;console.log('host pileDist',host.flags.pileDist);
assert.strictEqual(host.flags.pileDist,6,'pileDist 6');
console.log('lote447 ok');})().catch(x=>{console.error(x);process.exit(1)});
