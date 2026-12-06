const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{
const ct=R.makeUnit(db,'C TAN SHARD OF THE NIGHTBRINGER',{owner:0}),en=R.makeUnit(db,'WRAITHBLADES',{owner:1}),wb=R.makeUnit(db,'WARBOSS IN MEGA ARMOUR',{owner:0});
[ct,en,wb].forEach((u,i)=>{u.location='battlefield';u.models.forEach((m,j)=>{m.x=10+j*0.5+(i==1?3:i==2?30:0);m.y=10+(i==2?20:0);m.onBattlefield=true;m.mods=m.mods||{}})});
const g=new Game({units:[ct,en,wb],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>d();UA.install(g);
g.dice.d6=()=>6;const w0=en.models.reduce((s,m)=>s+(m.destroyed?0:m.wounds),0);await g.trigger('endOfFight',0);const w1=en.models.reduce((s,m)=>s+(m.destroyed?0:m.wounds),0);console.log('Drain',w0,w1);assert(w1<w0,'Drain Life');
assert((g.activeEffects||[]).some(e=>e.target===wb&&e.stratagem==='Dead Brutal'),'dead brutal');
console.log('lote459 ok');})().catch(x=>{console.error(x);process.exit(1)});
