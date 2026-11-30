const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),U=require('../unit');const db=R.loadDB();
(async()=>{
const cawl=R.makeUnit(db,'BELISARIUS CAWL',{owner:0}),fr=R.makeUnit(db,'SECUTARII HOPLITES',{owner:0}),en=R.makeUnit(db,'WRAITHBLADES',{owner:1});
[cawl,fr,en].forEach((u,i)=>{u.location='battlefield';u.models.forEach((m,j)=>{m.x=10+j*0.5+(i==1?2:0)+(i==2?30:0);m.y=10;m.onBattlefield=true;m.mods=m.mods||{}})});
const g=new Game({units:[cawl,fr,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};
let pick='Shroudpsalm';g.ask=async(q,p,o,d)=>q==='chooseAbilityOption'?pick:d();UA.install(g);
const act=n=>(g.activeEffects||[]).filter(e=>e.stratagem===n&&e.target===fr&&!e.ended).length;
g.active=0;await g.trigger('startOfCommand',0);
assert(act('Shroudpsalm')===1,'Shroudpsalm da Stealth a la unidad amiga a 6"');assert(act('Binharic Courage')===0);
pick='Mantra Of Discipline';await g.trigger('startOfCommand',0);
assert(act('Binharic Courage')===1,'Binharic Courage da +1 OC');assert(act('Shroudpsalm')===0,'Shroudpsalm retirada');
assert(cawl.models[0].keywords.includes('BATTLELINE'),'Cawl obtiene BATTLELINE');
pick='Invocation Of Machine Vengeance';await g.trigger('startOfCommand',0);
assert(cawl.flags.machineVengeance===en,'objetivo Machine Vengeance');assert(!cawl.models[0].keywords.includes('BATTLELINE'),'BATTLELINE retirada');assert(act('Binharic Courage')===0);

{const sk=R.makeUnit(db,'THE SILENT KING',{owner:0}),nec=R.makeUnit(db,'IMMORTALS',{owner:0});
[sk,nec].forEach((u,i)=>{u.location='battlefield';u.models.forEach((m,j)=>{m.x=10+j*0.5+(i?2:0);m.y=20;m.onBattlefield=true;m.mods=m.mods||{}})});
const g2=new Game({units:[sk,nec],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g2.notify=async()=>{};let pk='Relentless March';g2.ask=async(q,p,o,d)=>q==='chooseAbilityOption'?pk:d();UA.install(g2);
await g2.trigger('startOfRound');
assert((g2.activeEffects||[]).some(e=>e.stratagem==='Relentless March'&&e.target===nec&&!e.ended),'Relentless March da +2" M');
pk='Phaeron Of The Blades';await g2.trigger('startOfRound');
assert(!(g2.activeEffects||[]).some(e=>e.stratagem==='Relentless March'&&e.target===nec&&!e.ended)&&(g2.activeEffects||[]).some(e=>e.stratagem==='Phaeron Of The Blades'&&e.target===nec&&!e.ended),'cambio de modo');}
console.log('lote477 ok');})().catch(x=>{console.error(x);process.exit(1)});
