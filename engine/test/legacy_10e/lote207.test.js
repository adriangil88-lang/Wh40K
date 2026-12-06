const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{const a=R.makeUnit(db,'VIGILATORS',{owner:0}),b=R.makeUnit(db,'CONTEMPTOR-GALATUS DREADNOUGHT',{owner:0});
const g=new Game({units:[a,b],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();UA.install(g);
const has=(u,st)=>(g.activeEffects||[]).some(e=>e.target===u&&e.ops.some(o=>o.k==='def.mod'&&o.stat===st&&o.n===-1&&o.scope==='melee'));
assert(has(a,'to hit'),'Deft Parry');assert(has(b,'to wound'),'Galatus Shield');console.log('lote207 ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
