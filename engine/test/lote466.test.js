const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),E=require('../effects');const db=R.loadDB();
(async()=>{
const dr=R.makeUnit(db,'HEAVY GUN DRONES',{owner:0}),fr=R.makeUnit(db,'STRIKE TEAM',{owner:0}),en=R.makeUnit(db,'WRAITHBLADES',{owner:1});
[dr,fr,en].forEach((u,i)=>{u.location='battlefield';u.models.forEach((m,j)=>{m.x=10+j*0.5+(i==1?3:0);m.y=10+(i==2?20:0);m.onBattlefield=true;m.mods=m.mods||{}})});
const g=new Game({units:[dr,fr,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>d();UA.install(g);
let called=0;E.runShootNow=async(gg,o)=>{called++;assert(o.onlyTarget===en);};
g.active=1;g.turn=2;g.phase='shooting';g.lastShotTargets=new Set([fr]);await g.trigger('afterShooting',en);assert(called===1,'Drone Escort dispara');
await g.trigger('afterShooting',en);assert(called===1,'una vez por turno');
console.log('lote466 ok');})().catch(x=>{console.error(x);process.exit(1)});
