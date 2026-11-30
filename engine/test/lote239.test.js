const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),U=require('../unit');const db=R.loadDB();
(async()=>{const mk=(n,o=0)=>R.makeUnit(db,n,{owner:o});const ct=mk('CASTELLAN'),gg=mk("GAUNT'S GHOSTS"),yv=mk('YVRAINE'),ht=mk('HIVE TYRANT'),en=mk('BATTLE SISTERS SQUAD',1);
const g=new Game({units:[ct,gg,yv,ht,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});const msgs=[];g.notify=async m=>msgs.push(m);g.ask=async(k,p,pl,d)=>(k==='useUnitAbility'?true:d());UA.install(g);
const ins=JSON.stringify(g.unitAbilReport.installed);for(const n of ['Prioritised Eradication','Covert Stealth Team','Vehement Aggression','Word Of The Phoenix','Will Of The Hive Mind'])assert(ins.includes(n),'falta '+n);
for(const u of g.units){u.location='battlefield';u.models.forEach((m,i)=>{m.x=10+(i%5)*1.2+(u===en?40:0);m.y=10+Math.floor(i/5)*1.2;m.onBattlefield=true;});}
// Prioritised Eradication: destruir una unidad en melé con 4+ → +1PC
g.players[0].cp=3;g.dice.d6=()=>5;en.models.forEach(m=>{m.destroyed=true;m.killedByAtk={attackerUnit:ct,melee:true};});await g.trigger('unitDestroyed',en);assert.strictEqual(g.players[0].cp,4);
// Vehement Aggression: Ld forzado
g.phase='fight';const n0=g.activeEffects.length;g.dice.twoD6=()=>12;await g.trigger('unitSelectedToFight',ct,0);const ef=g.activeEffects.slice(n0).find(e=>e.stratagem==='Vehement Aggression');assert(ef&&ef.ops.length===2,'repite hit y wound');
// Covert Stealth Team
await g.trigger('endOfTurn',1);assert.strictEqual(gg.location,'reserves');assert.strictEqual(gg.flags.ingressRound1,true);assert(gg.models[0].mods.deepStrike);
await g.trigger('startOfShooting',0);assert.strictEqual(gg.models[0].mods.deepStrike,false);
assert(g.cpReducers&&g.cpReducers.length>=1);
console.log('lote239 ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
