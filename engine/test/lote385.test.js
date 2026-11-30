const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{
const r=R.makeUnit(db,'ROBOUTE GUILLIMAN',{owner:0}),i=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:0}),a=R.makeUnit(db,'ARJAC ROCKFIST',{owner:0});
[r,i,a].forEach((u,k)=>{u.location='battlefield';u.models.forEach((m,j)=>{m.x=10+j;m.y=10+k*3})});
const g=new Game({units:[r,i,a],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>d();UA.install(g);await g.trigger('startOfBattle');
assert.strictEqual(a.flags.lingerOnDeath,4,'Anvil: 4+');
await g.trigger('startOfMovement',0);assert((g.activeEffects||[]).some(e=>e.stratagem==='Author Of The Codex'),'Author Of The Codex');
console.log('lote385 ok');})().catch(e=>{console.error(e);process.exit(1)});
