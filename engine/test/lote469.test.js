const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{
const hk=R.makeUnit(db,'HAARKEN WORLDCLAIMER',{owner:0}),en=R.makeUnit(db,'WRAITHBLADES',{owner:1});
[hk,en].forEach((u,i)=>{u.location='battlefield';u.models.forEach((m,j)=>{m.x=10+j*0.5+(i?3:0);m.y=10;m.onBattlefield=true;m.mods=m.mods||{}})});
const g=new Game({units:[hk,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>d();UA.install(g);
assert(g.bsExtraFns&&g.bsExtraFns.length,'bsExtraFns registrado');
assert(g.bsExtraFns[0](1).length===0,'enemigo a fuerza completa no testea');
en.models[0].destroyed=true;en.models[0].wounds=0;
assert(g.bsExtraFns[0](1).includes(en),'enemigo bajo Starting Strength testea');
console.log('lote469 ok');})().catch(x=>{console.error(x);process.exit(1)});
