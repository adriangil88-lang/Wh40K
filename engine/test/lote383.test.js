const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{
const l=R.makeUnit(db,'LIEUTENANT WITH COMBI-WEAPON',{owner:0}),i=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:0});
[l,i].forEach((u,k)=>{u.location='battlefield';u.models.forEach((m,j)=>{m.x=10+j;m.y=10+k*3})});
const g=new Game({units:[l,i],scenario:{areas:[],objectives:[{id:1,x:30,y:20}],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>d();UA.install(g);await g.trigger('startOfBattle');
g.round=1;await g.trigger('startOfRound',1);
assert((g.activeEffects||[]).some(e=>e.target===i&&e.stratagem==='Priority Objective Identified'&&e.ops[0].what==='wound'&&e.ops[0].v===1),'rr herida 1 para ADEPTUS ASTARTES');
await g.trigger('startOfRound',1);assert.strictEqual((g.activeEffects||[]).filter(e=>e.target===i&&e.stratagem==='Priority Objective Identified').length,1,'una sola vez');
console.log('lote383 ok');})().catch(e=>{console.error(e);process.exit(1)});
