const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),U=require('../unit');const db=R.loadDB();
(async()=>{
const q=R.makeUnit(db,'MACRO-CANNON AQUILA STRONGPOINT',{owner:0}),e=R.makeUnit(db,'BOYZ',{owner:1}),e2=R.makeUnit(db,'BOYZ',{owner:1});
[q,e,e2].forEach((u,i)=>{u.location='battlefield';u.models.forEach((m,j)=>{m.x=10+j;m.y=(u===q?5:20+(u===e2?2:0));m.onBattlefield=true})});
const g=new Game({units:[q,e,e2],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(a,p,o,d)=>d();UA.install(g);await g.trigger('startOfBattle');
g.phase='shooting';g.active=0;let n=0;g.dice.twoD6=()=>{n++;return 2};
const w=U.alive(q)[0];await g.trigger('targetsSelected',q,[e],{kind:'normal'},[{model:q.models[0],weapon:{name:'Aquila macro-cannon'},targets:[{unit:e}]}]);
assert(n===2&&e.battleShocked&&e2.battleShocked,'test de BS al objetivo y a infantería enemiga a 3"');
console.log('lote407 ok');})().catch(e=>{console.error(e);process.exit(1)});
