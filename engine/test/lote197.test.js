const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{const cg=R.makeUnit(db,'CUSTODIAN GUARD',{owner:0}),vc1=R.makeUnit(db,'VIBRO CANNON PLATFORM',{owner:0}),vc2=R.makeUnit(db,'VIBRO CANNON PLATFORM',{owner:0}),dr=R.makeUnit(db,'SYDONIAN DRAGOONS WITH RADIUM JEZZAILS',{owner:0}),en=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});
const g=new Game({units:[cg,vc1,vc2,dr,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:7,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>(k==='useOncePerBattle'?true:d());UA.install(g);
[cg,vc1,vc2,dr,en].forEach((u,j)=>{u.location='battlefield';u.models.forEach((m,i)=>{m.onBattlefield=true;m.x=5+i+j*8;m.y=10;});});
// Sentinel Storm
let shots=0;g.shoot=async()=>{shots++;};g.shootingTypes=()=>['normal'];g.phase='shooting';g.active=0;
await g.trigger('afterShooting',cg,'normal');assert.strictEqual(shots,1);await g.trigger('afterShooting',cg,'normal');assert.strictEqual(shots,1,'una vez por batalla');
// Focused Hunters
await g.trigger('startOfBattle');assert.ok(g.activeEffects.some(e=>e.stratagem==='Focused Hunters'));
console.log('sonic effects',g.activeEffects.filter(e=>e.stratagem==='Sonic Destruction').length);
console.log('lote197 ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
