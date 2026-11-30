const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{
const b=R.makeUnit(db,'KHORNE BERZERKERS',{owner:0}),e=R.makeUnit(db,'BOYZ',{owner:1});
[b,e].forEach(u=>{u.location='battlefield';u.models.forEach((m,j)=>{m.x=10+j;m.y=(u===b?5:8);m.onBattlefield=true})});
const g=new Game({units:[b,e],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>d();UA.install(g);await g.trigger('startOfBattle');
e.models.forEach(m=>{m.destroyed=true;m.wounds=0;m.killedByAtk={attModel:b.models[0]}});for(const m of e.models)await g.trigger('modelDestroyed',m);
await g.trigger('afterFight',b);assert(g.players[0].bloodshed===1,'1 punto de Bloodshed');
console.log('lote414 ok');})().catch(e=>{console.error(e);process.exit(1)});
