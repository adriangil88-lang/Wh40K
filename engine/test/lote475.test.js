const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),U=require('../unit');const db=R.loadDB();
(async()=>{
const kt=R.makeUnit(db,'KILL TANK',{owner:0}),e1=R.makeUnit(db,'WRAITHBLADES',{owner:1}),e2=R.makeUnit(db,'WRAITHGUARD',{owner:1});
[kt,e1,e2].forEach((u,i)=>{u.location='battlefield';u.models.forEach((m,j)=>{m.x=10+j*0.5+i*2;m.y=10;m.onBattlefield=true;m.mods=m.mods||{}})});
const g=new Game({units:[kt,e1,e2],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>d();UA.install(g);
let tested=0;g.on('battleShockFailed',async()=>{tested++});
g.active=0;g.phase='shooting';
for(let i=0;i<40&&!tested;i++){kt.flags.hitUnits=new Set([e1]);kt.flags.hitWeps=new Map([[e1,new Set(['Tank kannon'])]]);await g.trigger('afterShooting',kt);}
assert(tested>0,'Da Biggest Boom provoca tests de battle-shock');
console.log('lote475 ok');})().catch(x=>{console.error(x);process.exit(1)});
