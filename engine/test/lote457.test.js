const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{
const bs=R.makeUnit(db,'FOUL BLIGHTSPAWN',{owner:0}),en=R.makeUnit(db,'WRAITHBLADES',{owner:1}),dt=R.makeUnit(db,'DEATHSHROUD TERMINATORS',{owner:0});
[bs,en].forEach((u,i)=>{u.location='battlefield';u.models.forEach((m,j)=>{m.x=10+j+i*7;m.y=10;m.onBattlefield=true})});
const g=new Game({units:[bs,en,dt],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>d();UA.install(g);
assert(bs.flags.bioMinefield===9,'stink');assert(g.bioMinefield(en),'enemy a 9"');en.models.forEach(m=>m.x+=20);assert(!g.bioMinefield(en),'lejos');
assert(dt.flags.dsAfflictedDist===6,'death approaches');
console.log('lote457 ok');})().catch(x=>{console.error(x);process.exit(1)});
