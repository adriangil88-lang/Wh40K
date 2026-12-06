const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),U=require('../unit');const db=R.loadDB();
(async()=>{const sp=R.makeUnit(db,'SPIRITSEER',{owner:0}),wg=R.makeUnit(db,'WRAITHGUARD',{owner:0}),sw=R.makeUnit(db,'STARWEAVER',{owner:0}),tr=R.makeUnit(db,'TROUPE',{owner:0}),en=R.makeUnit(db,'TERMAGANTS',{owner:1});
const g=new Game({units:[sp,wg,sw,tr,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:5,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();UA.install(g);
const ins=JSON.stringify(g.unitAbilReport.installed);for(const n of ['Spirit Mark','Tears Of Isha','Rapid Embarkation'])assert(ins.includes(n),'falta '+n);
for(const u of g.units){u.location='battlefield';u.models.forEach((m,i)=>{m.x=10+i*1.5;m.y=10;m.onBattlefield=true;});}
en.models.forEach((m,i)=>{m.x=45+i*1.5;m.y=35;});
tr.models.forEach((m,i)=>{m.x=14+i*1.2;m.y=14;});sw.models.forEach((m,i)=>{m.x=14+i*2;m.y=12;});
// Tears Of Isha: cura D3
wg.models[0].wounds=Math.max(1,wg.models[0].prof.W-3);const w0=wg.models[0].wounds;
g.active=0;await g.trigger('startOfCommand',0);assert(wg.models[0].wounds>w0,'recupera heridas');
// una vez por turno
const w1=wg.models[0].wounds;wg.models[0].wounds=Math.max(1,wg.models[0].prof.W-3);const w2=wg.models[0].wounds;await g.trigger('startOfCommand',0);assert.strictEqual(wg.models[0].wounds,w2,'una vez por turno');
// Tears Of Isha devuelve modelo
g.turn++;wg.models[0].wounds=wg.models[0].prof.W;if(wg.models.length>1){wg.models[1].destroyed=true;wg.models[1].onBattlefield=false;await g.trigger('startOfCommand',0);assert(!wg.models[1].destroyed,'vuelve el modelo');}
// Spirit Mark
const T=require('../terrain');const ov=T.visible;T.visible=()=>true;g.phase='movement';g.turn++;
await g.trigger('unitSelectedToMove',sp,'normal',0);
assert((g.activeEffects||[]).some(e=>e.stratagem==='Spirit Mark'&&e.target===wg),'marca aplicada');
await g.trigger('startOfMovement');assert(!(g.activeEffects||[]).some(e=>e.stratagem==='Spirit Mark'),'se retira');T.visible=ov;
// Rapid Embarkation
g.engagedWith=()=>[];g.phase='fight';sw.embarked=[];g.canEmbark=()=>true;let emb=null;g.embark=async(c,t)=>{emb=[c,t];};
await g.trigger('endOfFight',0);assert(emb&&emb[0]===tr&&emb[1]===sw,'Rapid Embarkation embarca la Troupe');
sw.embarked=[tr];emb=null;await g.trigger('endOfFight',0);assert(!emb,'no si ya hay embarcados');
console.log('lote221 ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
