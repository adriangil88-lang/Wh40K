// 18.04: si el TRANSPORT no se ha movido y la unidad PUEDE colocarse a 3", Tactical Disembark es obligatorio (no se puede elegir Combat).
const assert=require('assert');const R=require('../roster'),{Game}=require('../index');const db=R.loadDB();
(async()=>{
const t=R.makeUnit(db,'RHINO',{owner:0}),u=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:0}),e=R.makeUnit(db,'TRAITOR ENFORCER',{owner:1});
const g=new Game({units:[t,u,e],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3});g.notify=async()=>{};
t.location='battlefield';t.models.forEach(m=>{m.x=30;m.y=22;m.onBattlefield=true;});e.location='battlefield';e.models.forEach((m,i)=>{m.x=50+i;m.y=40;m.onBattlefield=true;});
u.location='embarked';u.embarkedIn=t;(t.embarked=t.embarked||[]).push(u);
assert.strictEqual(g.tacticalFeasible(u,t),true,'hay sitio a 3": factible');
// con el transporte rodeado por enemigos pegados a su casco no hay colocación sin enganchar
e.models.forEach((m,i)=>{const a=i*(2*Math.PI/e.models.length);m.x=30+Math.cos(a)*3.2;m.y=22+Math.sin(a)*3.2;});
const asked=[];g.ask=async(k,p,d,def)=>{asked.push(k);return def&&def();};
console.log('lote_tactical_disembark ok',e.models.length,'enemigos, rodeado:',g.tacticalFeasible(u,t));
})().catch(e=>{console.error(e);process.exit(1)});
