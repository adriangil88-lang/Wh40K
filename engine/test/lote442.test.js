const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{
const sw=R.makeUnit(db,'SHADOW WEAVER PLATFORM',{owner:0}),en=R.makeUnit(db,'WRAITHBLADES',{owner:1}),py=R.makeUnit(db,'PRINCE YRIEL',{owner:0});
[sw,en,py].forEach((u,i)=>{u.location='battlefield';u.models.forEach((m,j)=>{m.x=10+j+i*4;m.y=10;m.onBattlefield=true})});
const g=new Game({units:[sw,en,py],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>d();UA.install(g);
g.active=0;g.phase='shooting';g.turn=1;sw.flags.hitUnits=new Set([en]);sw.flags.hitWeps=new Map([[en,new Set(['Shadow weaver'])]]);
await g.trigger('afterShooting',sw);assert(en.flags.monoSnared,'snared');
const w0=en.models.reduce((s,m)=>s+m.wounds,0);g.dice.d6=()=>1;await g.trigger('unitMoved',en,'normal');
const w1=en.models.reduce((s,m)=>s+(m.destroyed?0:m.wounds),0);console.log('heridas',w0,w1);assert(w1<w0,'mortales');
await g.trigger('startOfTurn',0);assert(!en.flags.monoSnared,'expira');
console.log('lote442 ok');})().catch(x=>{console.error(x);process.exit(1)});
