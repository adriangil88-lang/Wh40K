const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),A=require('../attack');const db=R.loadDB();
(async()=>{
const co=R.makeUnit(db,'INQUISITOR COTEAZ',{owner:0}),ag=R.makeUnit(db,'INQUISITORIAL AGENTS',{owner:0});
[co,ag].forEach((u,i)=>{u.location='battlefield';u.models.forEach((m,j)=>{m.x=10+j;m.y=10+i*3;m.onBattlefield=true})});
const g=new Game({units:[co,ag],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>d();UA.install(g);
g.attachUnits(ag,co);await g.trigger('startOfBattle');
const m=ag.models.find(x=>!co.models.includes(x));assert.strictEqual(m.prof.InSv,6,'6+ invulnerable al bodyguard');
assert(m.mods.invCond&&m.mods.invCond.length===1,'condicional registrada');
assert(m.mods.invCond[0].fn({psychic:true}),'4+ vs psíquico');assert(!m.mods.invCond[0].fn({psychic:false,attackerUnit:{keywords:[]}}),'no vs normal');
assert(m.mods.invCond[0].fn({attModel:{keywords:['DAEMON']}}),'4+ vs DAEMON');
console.log('lote429 ok');})().catch(x=>{console.error(x);process.exit(1)});
