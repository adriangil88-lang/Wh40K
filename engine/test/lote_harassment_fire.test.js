// v1.7 Harassment Fire (Vyper): tras disparar, si está sin enganchar, movimiento normal D6" y sin carga
const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
const v=R.makeUnit(db,'VYPERS',{owner:0}),e=R.makeUnit(db,'TRAITOR ENFORCER',{owner:1});
assert(/when this unit has shot, if this unit is unengaged/.test(v.sheet.rules.abilities.find(a=>a.name==='Harassment Fire').text));
const g=new Game({units:[v,e],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3});g.notify=async()=>{};UA.install(g);
v.models.forEach((m,i)=>{m.x=20+i*2;m.y=20;});e.models.forEach(m=>{m.x=50;m.y=20;});
let moved=false;g.runMove=async()=>{moved=true;return true;};
(async()=>{await g.trigger('startOfBattle');g.phase='shooting';g.active=0;await g.trigger('afterShooting',v);
assert(moved,'se hace el movimiento');assert(g.tf(v).noCharge,'sin carga');console.log('lote_harassment_fire ok');})().catch(x=>{console.error(x);process.exit(1)});
