const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{
const t=R.makeUnit(db,'TOXICRENE',{owner:0}),m=R.makeUnit(db,'MALANTHROPE',{owner:0}),e=R.makeUnit(db,'BOYZ',{owner:1});
[t,m,e].forEach((u,i)=>{u.location='battlefield';u.models.forEach((mm,j)=>{mm.x=10+j;mm.y=5+i*3;mm.onBattlefield=true})});
const g=new Game({units:[t,m,e],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>d();UA.install(g);await g.trigger('startOfBattle');
assert(t.flags.graspingTendrils,'flag Grasping Tendrils');
g.engagedWith=x=>x===e?[t]:[x===t?e:null].filter(Boolean);g.offerStratagemWindow=async()=>{};g.dice.d6=()=>4;const r=await g.moveFallback(e,1);assert.strictEqual(r,true);assert(g.tf(e).stationary,'permanece inmóvil con 3+');
await g.trigger('unitSelectedToFight',m,0);assert((g.activeEffects||[]).some(x=>x.target===m&&x.stratagem==='Prey Adaptation'),'Prey Adaptation');
console.log('lote397 ok');})().catch(e=>{console.error(e);process.exit(1)});
