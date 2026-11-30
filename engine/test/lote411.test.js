const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),U=require('../unit');const db=R.loadDB();
(async()=>{
const mv=R.makeUnit(db,'MORVENN VAHL',{owner:0}),e=R.makeUnit(db,'BOYZ',{owner:1});
[mv,e].forEach(u=>{u.location='battlefield';u.models.forEach((m,j)=>{m.x=10+j;m.y=(u===mv?5:8);m.onBattlefield=true})});
const g=new Game({units:[mv,e],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>q==='useUnitAbility'?true:d();UA.install(g);await g.trigger('startOfBattle');
g.players[0].miracle=[4];let gained=0;g.players[0].gainMiracle=async()=>{gained++};
g.phase='fight';g.active=0;await g.trigger('unitSelectedToFight',mv);
assert(g.players[0].miracle.length===0,'descarta dado');const ef=(g.activeEffects||[]).filter(x=>/Righteous Repugnance/.test(x.stratagem));assert(ef.length===1&&ef[0].ops.length===2,'efecto A+3');
e.models.forEach(m=>{m.destroyed=true;m.wounds=0;m.killedByAtk={attModel:mv.models[0]}});for(const m of e.models)await g.trigger('modelDestroyed',m);
await g.trigger('afterFight',mv);assert(gained===1,'gana dado de milagro');
console.log('lote411 ok');})().catch(e=>{console.error(e);process.exit(1)});
