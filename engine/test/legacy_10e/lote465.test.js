const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{
const bb=R.makeUnit(db,'BURNA-BOMMER',{owner:0}),en=R.makeUnit(db,'WRAITHBLADES',{owner:1}),ip=R.makeUnit(db,'IRON PRIEST',{owner:0});
[bb,en,ip].forEach((u,i)=>{u.location='battlefield';u.models.forEach((m,j)=>{m.x=10+j*0.5+(i==1?10:0);m.y=10+(i==2?30:0);m.onBattlefield=true;m.mods=m.mods||{}})});
const g=new Game({units:[bb,en,ip],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>d();UA.install(g);
g.active=1;g.turn=2;g.phase='fight';g.dice.d6=()=>5;const w0=en.models.reduce((s,m)=>s+(m.destroyed?0:m.wounds),0);await g.trigger('endOfPhase');const w1=en.models.reduce((s,m)=>s+(m.destroyed?0:m.wounds),0);console.log('Burna',w0,w1,en.flags.cannotBeHidden,en.flags.noCover);assert(w1<w0&&en.flags.cannotBeHidden&&en.flags.noCover,'Burna Bomb');
g.active=0;g.turn=3;await g.trigger('endOfPhase');assert(!en.flags.cannotBeHidden,'expira');
console.log('lote465 ok');})().catch(x=>{console.error(x);process.exit(1)});
