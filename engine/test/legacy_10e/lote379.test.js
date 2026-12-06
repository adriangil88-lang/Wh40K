const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),EF=require('../effects');const db=R.loadDB();
(async()=>{
const v=R.makeUnit(db,'VICTRIX HONOUR GUARD',{owner:0}),j=R.makeUnit(db,'JAVELIN ATTACK SPEEDER',{owner:0}),e=R.makeUnit(db,'BOYZ',{owner:1});
[v,j,e].forEach(u=>{u.location='battlefield';u.models.forEach((m,k)=>{m.x=10+k;m.y=10+(u===e?20:0)})});
const g=new Game({units:[v,j,e],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,o,d)=>d();UA.install(g);await g.trigger('startOfBattle');
await g.trigger('unitSelectedToFight',v,0);
assert((g.activeEffects||[]).some(x=>x.target===v&&x.stratagem==='Banner Of Macragge'&&x.ops.some(o=>o.k==='atk.mod'&&o.stat==='s')),'Banner 2ª frase');
await g.trigger('unitSelectedToFight',v,0);assert.strictEqual((g.activeEffects||[]).filter(x=>x.stratagem==='Banner Of Macragge').length,1,'1/batalla por ejército');
let surged=0;g.surgeMove=async()=>{surged++};g.phase='shooting';g.active=1;
await g.trigger('modelDestroyed',v.models[0]);v.models[0].unit=v;await g.trigger('modelDestroyed',v.models[0]);await g.trigger('afterShooting',e,'ranged');assert.strictEqual(surged,1,'Glory Of Ultramar');
console.log('lote379 ok');})().catch(e=>{console.error(e);process.exit(1)});
