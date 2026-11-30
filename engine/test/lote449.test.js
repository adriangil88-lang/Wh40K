const assert=require('assert');const A=require('../attack');
const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{
assert(A.woundRoll,'woundRoll exportado');
// S4 vs T4 necesita 4+: con mod 0, roll 4 => crit; roll 3 => fail
assert.strictEqual(A.woundRoll(4,4,4,0,-1).result,'crit');assert.strictEqual(A.woundRoll(3,4,4,0,-1).result,'fail');assert.strictEqual(A.woundRoll(3,4,4,1,-1).result,'crit');assert.strictEqual(A.woundRoll(1,4,4,1,-1).result,'fail');
const va=R.makeUnit(db,'VINDICARE ASSASSIN',{owner:0});va.location='battlefield';va.models.forEach((m,j)=>{m.x=10+j;m.y=10;m.onBattlefield=true});
const g=new Game({units:[va],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>q==='useOncePerBattle'?true:d();UA.install(g);
g.active=0;g.phase='shooting';g.turn=1;
await g.trigger('targetsSelected',va,[],{},[{weapon:{name:'Exitus rifle'},targets:[]}]);
assert((g.activeEffects||[]).some(e=>e.stratagem==='Shieldbreaker'),'efecto');
console.log('lote449 ok');})().catch(x=>{console.error(x);process.exit(1)});
