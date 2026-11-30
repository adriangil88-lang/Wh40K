const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{
const va=R.makeUnit(db,'VINDICARE ASSASSIN',{owner:0}),en=R.makeUnit(db,'WRAITHBLADES',{owner:1});
[va,en].forEach((u,i)=>{u.location='battlefield';u.models.forEach((m,j)=>{m.x=10+j+i*4;m.y=10;m.onBattlefield=true;m.mods=m.mods||{}})});
const g=new Game({units:[va,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>d();UA.install(g);
g.active=0;g.phase='shooting';await g.trigger('unitSelectedToShoot',va,0);
assert(en.flags.noLoneOp);assert.strictEqual(en.models[0].mods.detectionRange,30);
await g.trigger('afterShooting',va);assert(!en.flags.noLoneOp);assert.strictEqual(en.models[0].mods.detectionRange,undefined);
console.log('lote451 ok');})().catch(x=>{console.error(x);process.exit(1)});
