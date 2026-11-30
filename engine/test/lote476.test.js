const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{
const ls=R.makeUnit(db,'LONGSTRIKE',{owner:0});ls.location='battlefield';ls.models.forEach((m,j)=>{m.x=10;m.y=10;m.onBattlefield=true;m.mods=m.mods||{}});
const g=new Game({units:[ls],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>d();UA.install(g);
await g.trigger('unitSelectedToShoot',ls,0);
assert(ls.flags.freeRr&&ls.flags.freeRr.hit===1&&ls.flags.freeRr.either,'Targeting Array concede 1 re-roll');
await g.trigger('afterShooting',ls);assert(!ls.flags.freeRr,'se retira tras disparar');
console.log('lote476 ok');})().catch(x=>{console.error(x);process.exit(1)});
