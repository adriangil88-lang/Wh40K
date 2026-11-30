const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{
const ww=R.makeUnit(db,'WAR WALKERS',{owner:0}),en=R.makeUnit(db,'WRAITHBLADES',{owner:1});
[ww,en].forEach((u,i)=>{u.location='battlefield';u.models.forEach((m,j)=>{m.x=10+j+i*8;m.y=10;m.onBattlefield=true})});
const g=new Game({units:[ww,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>d();UA.install(g);
g.active=0;g.phase='shooting';g.turn=1;ww.flags.hitUnits=new Set([en]);
await g.trigger('afterShooting',ww);
assert(g.activeEffects&&g.activeEffects.some(e=>e.stratagem==='Crystalline Targeting'),'efecto aplicado');
const n=g.activeEffects.length;await g.trigger('afterShooting',ww);assert.strictEqual(g.activeEffects.length,n,'una vez por turno');
console.log('lote434 ok');})().catch(x=>{console.error(x);process.exit(1)});
