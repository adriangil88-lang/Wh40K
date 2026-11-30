const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{
const lr=R.makeUnit(db,'LEMAN RUSS DEMOLISHER',{owner:0}),en=R.makeUnit(db,'WRAITHBLADES',{owner:1});
[lr,en].forEach((u,i)=>{u.location='battlefield';u.models.forEach((m,j)=>{m.x=10+j+i*3;m.y=10;m.onBattlefield=true})});
const g=new Game({units:[lr,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>d();UA.install(g);
assert(lr.flags.blastEngagedName&&lr.flags.noEngHitPenalty,'flags');
assert(lr.flags.blastEngagedName.test('Demolisher battle cannon')&&!lr.flags.blastEngagedName.test('Lascannon'));
console.log('lote435 ok');})().catch(x=>{console.error(x);process.exit(1)});
