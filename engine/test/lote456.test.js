const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{
const mo=R.makeUnit(db,'MORTARION',{owner:0}),lo=R.makeUnit(db,'LOCUS',{owner:0}),en=R.makeUnit(db,'WRAITHBLADES',{owner:1}),dp=R.makeUnit(db,'DAEMON PRINCE OF NURGLE WITH WINGS',{owner:0});
[mo,lo,en,dp].forEach((u,i)=>{u.location='battlefield';u.models.forEach((m,j)=>{m.x=10+j+(i==2?3:0);m.y=5+(i==2?0:i*8);m.onBattlefield=true;m.mods=m.mods||{}})});
const g=new Game({units:[mo,lo,en,dp],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>d();UA.install(g);
g.active=0;g.turn=1;g.phase='movement';g.dice.d6=()=>6;const w0=en.models.reduce((s,m)=>s+(m.destroyed?0:m.wounds),0);await g.trigger('endOfMovement');const w1=en.models.reduce((s,m)=>s+(m.destroyed?0:m.wounds),0);console.log('Host',w0,w1);assert(w1<w0,'Host Of Plagues MW');
assert(dp.flags.forceDesperateRange===6);
console.log('lote456 ok');})().catch(x=>{console.error(x);process.exit(1)});
