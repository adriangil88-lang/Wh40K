const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{
const h=R.makeUnit(db,'HOSPITALLER',{owner:0}),b=R.makeUnit(db,'BATTLE SISTERS SQUAD',{owner:0});
[h,b].forEach((u,i)=>{u.location='battlefield';u.models.forEach((m,j)=>{m.x=10+j;m.y=5+i*3;m.onBattlefield=true})});
const g=new Game({units:[h,b],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>d();UA.install(g);
g.attachUnits(b,h);await g.trigger('startOfBattle');
const dead=b.models.find(m=>!(m.keywords||[]).includes('CHARACTER'));dead.destroyed=true;dead.wounds=0;
g.active=0;await g.trigger('startOfCommand');assert(!dead.destroyed&&dead.wounds>0,'modelo devuelto');
console.log('lote404 ok');})().catch(e=>{console.error(e);process.exit(1)});
