const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),U=require('../unit');const db=R.loadDB();
(async()=>{const b=R.makeUnit(db,'BAHARROTH',{owner:0}),h=R.makeUnit(db,'SWOOPING HAWKS',{owner:0}),en=R.makeUnit(db,'TERMAGANTS',{owner:1});
const g=new Game({units:[b,h,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>k==='useUnitAbility'?true:d();UA.install(g);
assert(JSON.stringify(g.unitAbilReport.installed).includes('Cloudstrider'),'instalada');
for(const u of g.units){u.location='battlefield';u.models.forEach((m,i)=>{m.x=10+i;m.y=10;m.onBattlefield=true;});}
en.models.forEach((m,i)=>{m.x=50;m.y=40;});
h.components=[{unit:b,role:'leader',keywords:['CHARACTER']}];
// fin del turno rival, sin enganchar → reservas
g.engagedWith=()=>[];await g.trigger('endOfTurn',1);
assert.strictEqual(h.location,'reserves','la unidad liderada pasa a reservas');assert.strictEqual(b.location,'reserves','el líder también');
// con enganche: no
h.location='battlefield';b.location='battlefield';g.engagedWith=()=>[en];await g.trigger('endOfTurn',1);assert.strictEqual(h.location,'battlefield','enganchada: no');
// Deep Strike: beforeIngress fija awayDist 6 y noCharge
g.phase='movement';const opts={};h.models.forEach(m=>{m.keywords=[...(m.keywords||[]),'DEEP STRIKE'];});
await g.trigger('beforeIngress',h,0,opts);assert.strictEqual(opts.awayDist,6);assert.strictEqual(opts.noCharge,true);
// el turno propio no activa la salida a reservas
h.location='battlefield';g.engagedWith=()=>[];await g.trigger('endOfTurn',0);assert.strictEqual(h.location,'battlefield','solo fin de turno rival');
console.log('lote226 ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
