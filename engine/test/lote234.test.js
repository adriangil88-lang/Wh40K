const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),U=require('../unit');const db=R.loadDB();
(async()=>{const x=R.makeUnit(db,'X-101',{owner:0}),dx=R.makeUnit(db,'INQUISITOR DRAXUS',{owner:0}),kw=R.makeUnit(db,'YNNARI KABALITE WARRIORS',{owner:0}),lr=R.makeUnit(db,'LEMAN RUSS COMMANDER',{owner:0});
const g=new Game({units:[x,dx,kw,lr],scenario:{areas:[],objectives:[{id:1,x:10,y:10,controller:0}],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();UA.install(g);
const ins=JSON.stringify(g.unitAbilReport.installed),sk=JSON.stringify(g.unitAbilReport.skipped);for(const n of ['Bound Creation','Sadistic Raiders','Vox-Net','Authority Of The Inquisition'])assert(ins.includes(n),'falta '+n+' '+sk);
// Bound Creation: FNP 5+ solo al modelo TECH-PRIEST líder
const lead=R.makeUnit(db,'TECH-PRIEST DOMINUS',{owner:0});x.components=[{unit:lead,role:'leader'}];
assert.strictEqual(x.flags.fnpDyn(lead.models[0]),5);assert.strictEqual(x.flags.fnpDyn(x.models[0]),null);
// Sadistic Raiders: asegura el objetivo
kw.location='battlefield';kw.models.forEach(m=>{m.x=10;m.y=10;m.onBattlefield=true;});
await g.trigger('endOfCommand',0);assert.strictEqual(g.scenario.objectives[0].secured,0);
console.log('lote234 ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
