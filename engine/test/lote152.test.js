const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),U=require('../unit');const db=R.loadDB();
(async()=>{const n=R.makeUnit(db,'NORN EMISSARY',{owner:0}),e=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});
const g=new Game({units:[n,e],scenario:{areas:[],objectives:[{x:10,y:10,id:'o1'}],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};UA.install(g);
g.ask=async(k,p,pl,d)=>k==='selectAbilityMode'?pl.options[1]:d();
for(const m of n.models){m.x=10;m.y=10;m.onBattlefield=true;}n.location='battlefield';e.location='battlefield';
g.round=1;await g.trigger('startOfRound');const m=n.models[0];
assert.strictEqual(n.flags.fnpDyn(m),5);assert.strictEqual(U.ocOf(m),15);
m.x=50;assert.strictEqual(n.flags.fnpDyn(m),null);assert.strictEqual(U.ocOf(m),m.prof.OC);
console.log('lote152 ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
