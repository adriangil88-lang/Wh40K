const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{
const c=R.makeUnit(db,'CORSAIR VOIDSCARRED',{owner:0}),w=R.makeUnit(db,'WRAITHLORD',{owner:0}),e=R.makeUnit(db,'BOYZ',{owner:1});
[c,w,e].forEach((u,i)=>{u.location='battlefield';u.models.forEach((m,j)=>{m.x=10+j;m.y=5+i*3;m.onBattlefield=true})});
const g=new Game({units:[c,w,e],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>d();UA.install(g);await g.trigger('startOfBattle');
const ef=n=>(g.activeEffects||[]).filter(x=>x.stratagem===n);
assert(ef('Piratical Raiders').length===1&&ef('Piratical Raiders')[0].ops.length===2,'Piratical');
assert(ef('Fated Hero').length===1&&ef('Fated Hero')[0].ops.length===2,'Fated Hero');
console.log('lote400 ok');})().catch(e=>{console.error(e);process.exit(1)});
