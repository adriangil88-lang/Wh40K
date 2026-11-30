const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{
const ws=R.makeUnit(db,'WARPSMITH',{owner:0}),en=R.makeUnit(db,'LAND RAIDER',{owner:1});
[ws,en].forEach((u,i)=>{u.location='battlefield';u.models.forEach((m,j)=>{m.x=10+j*0.5+(i?5:0);m.y=10;m.onBattlefield=true;m.mods=m.mods||{}})});
const g=new Game({units:[ws,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>d();UA.install(g);
g.active=0;g.phase='movement';let n=0;g.on('battleShockFailed',async()=>{n++});
for(let i=0;i<30&&!en.battleShocked;i++){en.battleShocked=false;await g.trigger('endOfMovement');}
assert(en.battleShocked,'Enrage Machine Spirits provoca test (algún fallo en 30 intentos)');
console.log('lote471 ok');})().catch(x=>{console.error(x);process.exit(1)});
