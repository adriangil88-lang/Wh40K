const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{
const nb=R.makeUnit(db,'IMPERIAL NAVY BREACHERS',{owner:0}),wy=R.makeUnit(db,'WYVERN',{owner:0}),en=R.makeUnit(db,'WRAITHBLADES',{owner:1});
[nb,wy,en].forEach((u,i)=>{u.location='battlefield';u.models.forEach((m,j)=>{m.x=10+j+i*4;m.y=10;m.onBattlefield=true})});
const g=new Game({units:[nb,wy,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>q==='useOncePerBattle'?true:d();UA.install(g);
g.active=0;g.phase='shooting';g.turn=1;assert(nb.flags.gheistskull);
await g.trigger('unitSelectedToShoot',nb,0);assert((g.activeEffects||[]).some(e=>e.stratagem==='CAT Unit'),'CAT Unit');
const n=g.activeEffects.length;await g.trigger('unitSelectedToShoot',nb,0);assert.strictEqual(g.activeEffects.length,n,'una vez por batalla');
wy.flags.hitUnits=new Set([en]);wy.flags.hitWeps=new Map([[en,new Set(['Wyvern quad stormshard mortar'])]]);en.keywords=(en.keywords||[]).filter(k=>k!=='VEHICLE'&&k!=='MONSTER');
await g.trigger('afterShooting',wy);assert(en.flags.suppressed&&en.flags.suppressed.untilShoot,'suppressed');
await g.trigger('startOfTurn',0);assert(en.flags.suppressed,'persiste tras startOfTurn');
await g.trigger('startOfShooting',0);assert(!en.flags.suppressed,'expira en startOfShooting');
console.log('lote448 ok');})().catch(x=>{console.error(x);process.exit(1)});
