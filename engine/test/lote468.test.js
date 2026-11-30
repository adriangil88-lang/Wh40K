const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{
const nz=R.makeUnit(db,'NOISE MARINES',{owner:0}),en=R.makeUnit(db,'WRAITHBLADES',{owner:1}),na=R.makeUnit(db,'NORN ASSIMILATOR',{owner:0});
[nz,en,na].forEach((u,i)=>{u.location='battlefield';u.models.forEach((m,j)=>{m.x=10+j*0.5+(i==1?2:0)+(i==2?1:0);m.y=10+(i==2?0.5:0);m.onBattlefield=true;m.mods=m.mods||{}})});
const g=new Game({units:[nz,en,na],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>d();UA.install(g);
g.active=0;g.turn=1;g.phase='shooting';nz.flags.hitUnits=new Set([en]);await g.trigger('afterShooting',nz);assert(en.flags.crescendo===true,'crescendo marca');
await g.trigger('startOfShooting');assert(!en.flags.crescendo,'crescendo expira');
console.log('lote468 ok');})().catch(x=>{console.error(x);process.exit(1)});
