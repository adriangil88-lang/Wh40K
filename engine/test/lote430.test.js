const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),U=require('../unit');const db=R.loadDB();
(async()=>{
const b=R.makeUnit(db,'BLOODTHIRSTER',{owner:0}),e=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1}),x=R.makeUnit(db,'EXECRATOR',{owner:0}),rd=R.makeUnit(db,'ROGAL DORN BATTLE TANK',{owner:0});
[b,e,x,rd].forEach(u=>u.location='battlefield');b.models.forEach(m=>{m.x=10;m.y=10;m.onBattlefield=true});e.models.forEach((m,j)=>{m.x=11.5;m.y=10+j*1.1;m.onBattlefield=true});x.models.forEach(m=>{m.x=40;m.y=30;m.onBattlefield=true});rd.models.forEach(m=>{m.x=50;m.y=10;m.onBattlefield=true});
const g=new Game({units:[b,e,x,rd],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>d();UA.install(g);
g.phase='fight';g.active=0;g.dice.d6=()=>5;const w0=U.alive(e).reduce((s,m)=>s+m.wounds,0);
await g.trigger('endOfPhase');const w1=U.alive(e).reduce((s,m)=>s+m.wounds,0);console.log('heridas',w0,w1);assert(w1<w0,'Relentless Carnage: 8 mortales');
assert(rd.models[0].mods.dmgZeroOnce&&rd.models[0].mods.dmgZeroOnce.used===false,'Ablative Plating registrado');
console.log('lote430 ok');})().catch(x=>{console.error(x);process.exit(1)});
