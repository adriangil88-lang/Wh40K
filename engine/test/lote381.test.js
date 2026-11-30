const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{
const k=R.makeUnit(db,'KILLA KANS',{owner:0}),r=R.makeUnit(db,'KILL RIG',{owner:0}),b=R.makeUnit(db,'BOYZ',{owner:0});
[k,r,b].forEach((u,i)=>{u.location='battlefield';u.models.forEach((m,j)=>{m.x=10+j;m.y=10+i})});
const g=new Game({units:[k,r,b],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>d();UA.install(g);await g.trigger('startOfBattle');
g.dice.d6=()=>6;g.phase='shooting';await g.trigger('unitSelectedToShoot',k,0);
assert((g.activeEffects||[]).some(e=>e.target===k&&e.stratagem==='Shooty Power Trip'&&e.ops[0].k==='wep.A'),'5-6: +1 A');
g.phase='fight';await g.trigger('startOfFight');
assert((g.activeEffects||[]).some(e=>e.stratagem==='Spirit Of Gork (Psychic)'&&e.ops.some(o=>o.abil==='LETHAL HITS')),'6: lethal hits');
console.log('lote381 ok');})().catch(e=>{console.error(e);process.exit(1)});
