const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{
const a=R.makeUnit(db,'AQUILON CUSTODIANS',{owner:0});
const g=new Game({units:[a],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};UA.install(g);await g.trigger('startOfBattle');
const e=(g.activeEffects||[]).filter(x=>x.target===a&&x.ops.some(o=>o.k==='atk.rr'&&o.what==='wound'&&o.v===1&&o.cond&&o.cond.closest));
assert(e.length>=1,'rr wound 1 al objetivo más cercano');console.log('lote372 ok');})().catch(e=>{console.error(e);process.exit(1)});
