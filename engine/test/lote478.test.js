const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),U=require('../unit');const db=R.loadDB();
(async()=>{
const kt=R.makeUnit(db,'TRIUMPH OF SAINT KATHERINE',{owner:0}),bs=R.makeUnit(db,'BATTLE SISTERS SQUAD',{owner:0});
[kt,bs].forEach((u,i)=>{u.location='battlefield';u.models.forEach((m,j)=>{m.x=10+j*0.5+(i?2:0);m.y=10;m.onBattlefield=true;m.mods=m.mods||{}})});
const g=new Game({units:[kt,bs],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};
const seq=['Icon Of The Valorous Heart','Petals Of The Bloody Rose'];let i=0;g.ask=async(q,p,o,d)=>q==='chooseAbilityOption'?seq[i++]:d();UA.install(g);
const act=n=>(g.activeEffects||[]).filter(e=>e.stratagem===n&&e.target===bs&&!e.ended).length;
await g.trigger('startOfRound');
assert(act('Icon Of The Valorous Heart')===1&&act('Petals Of The Bloody Rose')===1,'dos reliquias activas');assert(act('The Fiery Heart')===0);
i=0;seq[0]='Simulacrum Of The Ebon Chalice';seq[1]='(ninguna)';await g.trigger('startOfRound');
assert(act('Icon Of The Valorous Heart')===0&&act('Petals Of The Bloody Rose')===0,'reliquias anteriores retiradas');
assert(kt.flags.ebonChaliceFn(bs)===true,'Ebon Chalice permite 2 Actos de Fe');

{const mg=R.makeUnit(db,'MAGNUS THE RED',{owner:0}),ts=R.makeUnit(db,'RUBRIC MARINES',{owner:0}),en=R.makeUnit(db,'WRAITHGUARD',{owner:1});
[mg,ts,en].forEach((u,i)=>{u.location='battlefield';u.models.forEach((m,j)=>{m.x=10+j*0.5+(i==1?2:0)+(i==2?12:0);m.y=30;m.onBattlefield=true;m.mods=m.mods||{}})});
const g2=new Game({units:[mg,ts,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g2.notify=async()=>{};let pk='Time Flux';g2.ask=async(q,p,o,d)=>q==='chooseAbilityOption'?pk:d();UA.install(g2);
await g2.trigger('startOfRound');assert((g2.activeEffects||[]).some(e=>e.stratagem==='Time Flux'&&e.target===ts&&!e.ended),'Time Flux +2" M');
pk='Treason Of Tzeentch';await g2.trigger('startOfRound');await g2.trigger('startOfShooting',1);
const W=require('../weapons');assert(en.models.some(m=>(m.weapons||[]).some(w=>w.range!=='Melee'&&W.has(w,'HAZARDOUS').length)),'armas del enemigo con HAZARDOUS');}
console.log('lote478 ok');})().catch(x=>{console.error(x);process.exit(1)});
