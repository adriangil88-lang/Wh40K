const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{
const e=R.makeUnit(db,'ETHEREAL',{owner:0}),k=R.makeUnit(db,'KHORNE BERZERKERS',{owner:0}),w=R.makeUnit(db,'WINGED TYRANID PRIME',{owner:0}),gh=R.makeUnit(db,'GREY HUNTERS',{owner:0}),en=R.makeUnit(db,'BOYZ',{owner:1});
[e,k,w,gh,en].forEach((u,i)=>{u.location='battlefield';u.models.forEach((m,j)=>{m.x=10+j;m.y=5+i*3;m.onBattlefield=true})});
const g=new Game({units:[e,k,w,gh,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>d();UA.install(g);await g.trigger('startOfBattle');
const cp0=g.players[0].cp;g.dice.d6=()=>5;await g.trigger('endOfCommand',0);assert.strictEqual(g.players[0].cp,cp0+1,'Coordinated Leadership +1 PC');
assert.strictEqual(w.flags.lingerOnDeath,4,'Death Blow');
let surged=0;g.surgeMove=async(u,p,d)=>{surged=d};g.phase='shooting';g.active=1;k.models[0].unit=k;await g.trigger('modelDestroyed',k.models[0]);await g.trigger('afterShooting',en,'ranged');assert(surged>=3,'Blood Surge D6+2');
assert((g.activeEffects||[]).some(x=>x.target===gh&&x.stratagem==='Cunning Hunters'&&x.ops.length===2),'Cunning Hunters');
console.log('lote390 ok');})().catch(e=>{console.error(e);process.exit(1)});
