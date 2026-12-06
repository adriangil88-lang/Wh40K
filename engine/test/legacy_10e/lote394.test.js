const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{
const mf=R.makeUnit(db,'MURDERFANG',{owner:0}),w=R.makeUnit(db,'WULFEN',{owner:0}),e=R.makeUnit(db,'BOYZ',{owner:1});
[mf,w,e].forEach((u,i)=>{u.location='battlefield';u.models.forEach((m,j)=>{m.x=10+j;m.y=5+i*3;m.onBattlefield=true})});
const g=new Game({units:[mf,w,e],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>d();UA.install(g);await g.trigger('startOfBattle');
assert(g.lingerAuras&&g.lingerAuras.length===1,'aura registrada');
g.phase='fight';g.active=1;g.dice.d6=()=>5;const m=w.models[0];m.destroyed=true;(g.destroyedNow ||= []).push({m,byAttack:true});await g.flushDestroyed();
assert(m.lingering,'Murder-Maker: el modelo WULFEN sigue en el campo con 4+');
console.log('lote394 ok');})().catch(e=>{console.error(e);process.exit(1)});
