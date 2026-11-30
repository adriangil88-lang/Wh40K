const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{
const am=R.makeUnit(db,'AMALLYN SHADOWGUIDE',{owner:0});let rg;try{rg=R.makeUnit(db,'RANGERS',{owner:0})}catch(e){rg=R.makeUnit(db,'SHROUD RUNNERS',{owner:0})}
[am,rg].forEach((u,i)=>{u.location='battlefield';u.models.forEach((m,j)=>{m.x=10+j;m.y=10+i*5;m.onBattlefield=true})});
const g=new Game({units:[am,rg],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};
g.ask=async(q,p,o,d)=>{if(q==='chooseAbilityOption'){return /destino/.test(o.ability)?'Reservas estratégicas':o.options[1]}return d()};UA.install(g);
await g.trigger('redeploy',0);
assert.strictEqual(rg.location,'reserves','Rangers a reservas');console.log('lote441 ok');})().catch(x=>{console.error(x);process.exit(1)});
