const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{
const u=R.makeUnit(db,'WRAITHKNIGHT',{owner:0}),e=R.makeUnit(db,'TRAITOR ENFORCER',{owner:1});
const g=new Game({units:[u,e],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};UA.install(g);
assert(/suncannon/.test(u.flags.rrAttCountHalf),'flag con armas');
const w=u.models[0].weapons.find(x=>/suncannon/i.test(x.name));
const asked=[];g.ask=async(k,p,d,def)=>{asked.push(k);return true;};
let calls=0;const orig=g.dice.expr.bind(g.dice);g.dice.expr=s=>{calls++;return calls===1?1:9;};
const n=await g.attackCount({unit:u,model:u.models[0],weapon:w},{abil:{},halfRange:true},e);
assert(asked.includes('rerollAttackCount')&&n===9,'repite a media distancia: '+n);
calls=0;asked.length=0;const n2=await g.attackCount({unit:u,model:u.models[0],weapon:w},{abil:{},halfRange:false},e);
assert(!asked.includes('rerollAttackCount')&&n2===1,'sin media distancia no repite');
console.log('lote366 ok');})().catch(e=>{console.error(e);process.exit(1)});
