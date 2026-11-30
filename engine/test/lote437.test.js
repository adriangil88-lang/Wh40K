const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{
const sp=R.makeUnit(db,'SECUTARII PELTASTS',{owner:0}),dj=R.makeUnit(db,'DEATH JESTER',{owner:0}),en=R.makeUnit(db,'WRAITHBLADES',{owner:1});
[sp,dj,en].forEach((u,i)=>{u.location='battlefield';u.models.forEach((m,j)=>{m.x=10+j+i*3;m.y=10;m.onBattlefield=true})});
const g=new Game({units:[sp,dj,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>d();UA.install(g);
g.active=0;g.phase='shooting';g.turn=1;
// Blind Barrage (WRAITHBLADES sin INFANTRY? forzar)
en.keywords=[...(en.keywords||[]),'INFANTRY'];sp.flags.hitUnits=new Set([en]);await g.trigger('afterShooting',sp);
console.log('suppressed',!!en.flags.suppressed, en.flags.suppressed&&en.flags.suppressed.srcUnit===sp);
// Death Is Not Enough
dj.flags.hitUnits=new Set([en]);let bs=false;g.on('battleShockFailed',()=>{bs=true});
await g.trigger('unitSelectedToShoot',dj);const m0=en.models[0];m0.killedByAtk={attackerUnit:dj};await g.trigger('modelDestroyed',m0);
assert(dj.flags._dineKilled.has(en),'registro de baja');
await g.trigger('afterShooting',dj);
console.log('lote437 ok');})().catch(x=>{console.error(x);process.exit(1)});
