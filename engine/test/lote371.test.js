const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{
const l=R.makeUnit(db,'AUTARCH',{owner:0}),b=R.makeUnit(db,'DARK REAPERS',{owner:0});
const g=new Game({units:[l,b],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};UA.install(g);
g.attachUnits(b,l);await g.trigger('startOfBattle');
assert(b.flags.advReroll||(g.activeEffects||[]).some(e=>e.target===b&&e.ops.some(o=>o.k==='unit.advReroll')),'host re-roll advance');
console.log('lote371 ok');})().catch(e=>{console.error(e);process.exit(1)});
