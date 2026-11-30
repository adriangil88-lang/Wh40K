const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),U=require('../unit');const db=R.loadDB();
(async()=>{
const p=R.makeUnit(db,'PARASITE OF MORTREX',{owner:0}),e=R.makeUnit(db,'BOYZ',{owner:1});
[p,e].forEach(u=>{u.location='battlefield';u.models.forEach((m,j)=>{m.x=20+j*1.5;m.y=(u===p?10:12.2);m.onBattlefield=true})});
const g=new Game({units:[p,e],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,a,o,d)=>d();UA.install(g);await g.trigger('startOfBattle');
g.dice.expr=()=>2;const dm=e.models[0];dm.destroyed=true;dm.killedByAtk={attModel:p.models[0],wName:'Barbed ovipositor'};
await g.trigger('modelDestroyed',dm);const n0=g.units.length;await g.trigger('afterFight',p);
const rs=g.units.find(x=>/RIPPER SWARMS/i.test(x.name));assert(rs&&g.units.length===n0+1,'Ripper Swarms añadida');assert(rs.models.length===2,'D3=2 modelos, hay '+rs.models.length);
console.log('lote409 ok');})().catch(e=>{console.error(e);process.exit(1)});
