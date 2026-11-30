const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{const rep=R.makeUnit(db,'REPRESSOR',{owner:0}),sis=R.makeUnit(db,'BATTLE SISTERS SQUAD',{owner:0}),en=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});
const g=new Game({units:[rep,sis,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();UA.install(g);
[rep,sis,en].forEach(u=>{u.location='battlefield';});rep.models.forEach(m=>{m.x=10;m.y=10;m.onBattlefield=true;});sis.models.forEach((m,i)=>{m.x=11+(i%5)*0.5;m.y=11+Math.floor(i/5)*0.5;m.onBattlefield=true;});en.models.forEach((m,i)=>{m.x=30+i;m.y=10;m.onBattlefield=true;});
if(!rep.capacity){console.log('lote168 skip: Repressor sin capacity');return;}
const targets=[sis];await g.trigger('chargeTargetsSelected',en,targets,1);
assert.strictEqual(sis.location,'embarked','embarcada');assert.strictEqual(sis.embarkedIn,rep);
const sis2=R.makeUnit(db,'BATTLE SISTERS SQUAD',{owner:0});sis2.location='battlefield';sis2.models.forEach((m,i)=>{m.x=11+i*0.3;m.y=12;m.onBattlefield=true;});g.units.push(sis2);
await g.trigger('chargeTargetsSelected',en,[sis2],1);assert.strictEqual(sis2.location,'battlefield','solo una vez por turno');
console.log('lote168 ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
