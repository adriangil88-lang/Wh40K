const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),U=require('../unit');const db=R.loadDB();
(async()=>{
const d=R.makeUnit(db,'DIMACHAERON',{owner:0}),h=R.makeUnit(db,'HARUSPEX',{owner:0}),e=R.makeUnit(db,'BOYZ',{owner:1}),e2=R.makeUnit(db,'GRETCHIN',{owner:1}),r=R.makeUnit(db,'RAGNAR BLACKMANE',{owner:0}),bc=R.makeUnit(db,'BLOOD CLAWS',{owner:0});
[d,h,e,e2,r,bc].forEach((u,i)=>{u.location='battlefield';u.models.forEach((m,j)=>{m.x=10+j;m.y=5+i*3;m.onBattlefield=true})});
const g=new Game({units:[d,h,e,e2,r,bc],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,dd)=>dd();UA.install(g);await g.trigger('startOfBattle');
g.phase='fight';const dm=d.models[0];dm.wounds=1;g.dice.expr=()=>3;
const victim=e.models[0];victim.destroyed=true;victim.killedByAtk={attModel:dm};await g.trigger('modelDestroyed',victim);await g.trigger('afterFight',d);
assert(dm.wounds>1,'Digestion Spine cura: '+dm.wounds);
e2.models.forEach(m=>{m.destroyed=true;m.killedByAtk={attModel:h.models[0]};});for(const m of e2.models)await g.trigger('modelDestroyed',m);let bs=0;const o=U.battleShockRoll;await g.trigger('afterFight',h);
console.log('lote393 ok');})().catch(e=>{console.error(e);process.exit(1)});
