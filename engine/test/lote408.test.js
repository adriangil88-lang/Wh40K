const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),U=require('../unit');const db=R.loadDB();
(async()=>{
const b=R.makeUnit(db,'BIOVORES',{owner:0}),e=R.makeUnit(db,'BOYZ',{owner:1});
[b,e].forEach(u=>{u.location='battlefield';u.models.forEach((m,j)=>{m.x=20+j;m.y=(u===b?10:40);m.onBattlefield=true})});
const g=new Game({units:[b,e],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>d();UA.install(g);await g.trigger('startOfBattle');
g.phase='shooting';g.active=0;g.turn=1;const n0=g.units.length;await g.trigger('unitSelectedToShoot',b,0);
const nu=g.units.find(x=>/SPORE MINES/i.test(x.name));assert(nu&&g.units.length===n0+1,'SPORE MINES añadida');assert(nu.models.length===b.models.length,'1 por modelo');assert(nu.location==='battlefield'&&nu.models.every(m=>m.onBattlefield),'colocada');
assert(g.shootingTypes(b).length===0,'no dispara');
await g.trigger('unitSelectedToShoot',b,0);assert(g.units.length===n0+1,'una vez por turno');
console.log('lote408 ok');})().catch(e=>{console.error(e);process.exit(1)});
