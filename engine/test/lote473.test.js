const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),U=require('../unit');const db=R.loadDB();
(async()=>{
const sp=R.makeUnit(db,'CANOPTEK SPYDERS',{owner:0}),sc=R.makeUnit(db,'CANOPTEK SCARAB SWARMS',{owner:0});
[sp,sc].forEach((u,i)=>{u.location='battlefield';u.models.forEach((m,j)=>{m.x=10+j*0.5+(i?3:0);m.y=10;m.onBattlefield=true;m.mods=m.mods||{}})});
const g=new Game({units:[sp,sc],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>d();UA.install(g);
const before=U.alive(sc).length;sc.models[0].destroyed=true;sc.models[0].wounds=0;
assert(U.alive(sc).length===before-1);
g.active=0;await g.trigger('startOfCommand',0);
assert(U.alive(sc).length>before-1,'Canoptek Swarm devuelve modelos');
console.log('lote473 ok');})().catch(x=>{console.error(x);process.exit(1)});
