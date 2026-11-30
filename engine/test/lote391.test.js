const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),U=require('../unit');const db=R.loadDB();
(async()=>{
const r=R.makeUnit(db,'RIPPER SWARMS',{owner:0}),e=R.makeUnit(db,'BOYZ',{owner:1}),d=R.makeUnit(db,'GUARDIAN DRONE',{owner:0}),s=R.makeUnit(db,'SPINDLE DRONES',{owner:0});
[r,e,d,s].forEach((u,i)=>{u.location='battlefield';u.models.forEach((m,j)=>{m.x=10+j;m.y=5+i*3;m.onBattlefield=true})});
const g=new Game({units:[r,e,d,s],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};UA.install(g);await g.trigger('startOfBattle');
const oc0=U.ocOf(e.models[0]);const eng=g.engagedWith.bind(g);g.engagedWith=x=>x===r?[e]:eng(x);
const oc1=U.ocOf(e.models[0]);assert.strictEqual(oc1,Math.ceil(oc0/2),'OC a la mitad (redondeo hacia arriba)');g.engagedWith=eng;assert.strictEqual(U.ocOf(e.models[0]),oc0,'sin engagement: OC normal');
assert((g.activeEffects||[]).some(x=>x.target===s&&x.stratagem.startsWith('Drone Commander')),'Drone Commander');
console.log('lote391 ok');})().catch(e=>{console.error(e);process.exit(1)});
