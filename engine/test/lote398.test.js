const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),U=require('../unit');const db=R.loadDB();
(async()=>{
const c=R.makeUnit(db,'CELESTIAN SACRESANTS',{owner:0}),can=R.makeUnit(db,'CANONESS',{owner:0}),s=R.makeUnit(db,'SICARIAN INFILTRATORS',{owner:0}),e=R.makeUnit(db,'BOYZ',{owner:1}),y=R.makeUnit(db,'THE YNCARNE',{owner:0});
[c,can,s,e,y].forEach((u,i)=>{u.location='battlefield';u.models.forEach((m,j)=>{m.x=10+j;m.y=5+i*3;m.onBattlefield=true})});
const g=new Game({units:[c,can,s,e,y],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>d();UA.install(g);await g.trigger('startOfBattle');
const has=()=>(g.activeEffects||[]).some(x=>x.target===c&&x.stratagem==='Sworn Protectors'&&x.ops[0].n===-1&&!x.ended);
assert(!has(),'sin líder: sin efecto');g.attachUnits(c,can);await g.trigger('startOfTurn');assert(has(),'con ADEPTA SORORITAS CHARACTER líder: -1 herir');
const h=U.bsHooks.find(x=>x.game===g&&x.mod&&x.mod(e)!==0);assert(h&&h.mod(e)<0,'Neurostatic: -1/-2 a enemigos a 6"');
y.models[0].wounds=1;const v=e.models[0];e.models.forEach(m=>{m.destroyed=true;m.killedByAtk={attModel:y.models[0]}});for(const m of e.models)await g.trigger('modelDestroyed',m);g.dice.expr=()=>2;await g.trigger('afterFight',y);assert(y.models[0].wounds>1,'Ethereal Form cura');
console.log('lote398 ok');})().catch(e=>{console.error(e);process.exit(1)});
