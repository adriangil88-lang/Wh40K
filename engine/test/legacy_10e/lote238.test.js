const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),U=require('../unit');const db=R.loadDB();
(async()=>{const mk=(n,o=0)=>R.makeUnit(db,n,{owner:o});const er=mk('LEMAN RUSS ERADICATOR'),ca=mk('CRUSADE ANCIENT'),as=mk('ASTORATH'),dk=mk('DEATH KORPS OF KRIEG'),en=mk('BATTLE SISTERS SQUAD',1);
const g=new Game({units:[er,ca,as,dk,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});const msgs=[];g.notify=async m=>msgs.push(m);g.ask=async(k,p,pl,d)=>(k==='useUnitAbility'?true:d());UA.install(g);
const ins=JSON.stringify(g.unitAbilReport.installed);for(const n of ['Urban Warfare','Vengeful Exhortation','Redeemer Of The Lost','Martial Honour','Death Korps Medi-Pack'])assert(ins.includes(n),'falta '+n);
assert.strictEqual(er.flags.urbanWarfare,true);assert.strictEqual(ca.flags.lingerOnDeath,4);assert.strictEqual(as.flags.lingerOnDeath,4);
for(const u of g.units){u.location='battlefield';u.models.forEach((m,i)=>{m.x=10+(i%5)*1.2+(u===en?20:0);m.y=10+Math.floor(i/5)*1.2+(u===dk?15:0);m.onBattlefield=true;});}
// Redeemer: bonus +1 si hay enemigo enganchado con T >= T propia
en.models.forEach((m,i)=>{m.x=as.models[0].x+1.3;m.y=as.models[0].y+i*0.01;});as.models[0].prof.T=1;
assert.strictEqual(as.flags.lingerBonusFn(as.models[0]),g.engagedWith(as).length?1:0);
// Medi-Pack: unidad por debajo de la fuerza inicial recupera modelos
for(let i=0;i<5;i++){dk.models[i].destroyed=true;dk.models[i].onBattlefield=false;}g.dice.expr=()=>3;
const before=U.alive(dk).length;await g.trigger('startOfCommand',0);assert(U.alive(dk).length>before,'recupera modelos');
console.log('lote238 ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
