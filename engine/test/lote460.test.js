const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{
const bm=R.makeUnit(db,'BIG MEK IN MEGA ARMOUR',{owner:0}),cr=R.makeUnit(db,'CRYPTOTHRALLS',{owner:0});
[bm,cr].forEach((u,i)=>{u.location='battlefield';u.models.forEach((m,j)=>{m.x=10+j*0.5;m.y=10+i*10;m.onBattlefield=true;m.mods=m.mods||{}})});
const g=new Game({units:[bm,cr],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>d();UA.install(g);
const m=bm.models[0];const W=m.wounds;m.wounds=Math.max(1,W-5);g.active=0;g.turn=1;g.phase='command';await g.trigger('startOfCommand');console.log('heal',W,m.wounds);assert(m.wounds>Math.max(1,W-5),'curó');
assert(cr.flags.lingerOnDeath===2,'vigour');
console.log('lote460 ok');})().catch(x=>{console.error(x);process.exit(1)});
