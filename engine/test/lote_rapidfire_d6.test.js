// FAQ v1.7: [RAPID FIRE D6+3] — se tira el dado (el +3 no es modificador) y Command Re-roll puede repetirlo.
const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{
const u=R.makeUnit(db,'KNIGHT PALADIN',{owner:0}),e=R.makeUnit(db,'TRAITOR ENFORCER',{owner:1});
const g=new Game({units:[u,e],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};UA.install(g);
const w=u.models[0].weapons.find(x=>/rapid-fire battle cannon/i.test(x.name));assert(w,'arma');
const W=require('../weapons');const abil=W.applicableAbilities(w,new Set());assert.strictEqual(abil['RAPID FIRE'][0].x,'D6+3');
const base=g.dice.expr(String(w.A)); // A del arma
let seq=[4,2];g.dice.expr=s=>String(s)==='D6+3'?seq.shift():1;   // 1ª tirada: A del arma (D6+3); 2ª: el dado de Rapid Fire
let off=null;g.rerollOffer=async(k,p,d)=>{off={k,d};return null;};
const n=await g.attackCount({unit:u,model:u.models[0],weapon:w},{abil,halfRange:true},e);
assert(n>=4+2,'A + dado (+BLAST)'); assert(off&&off.k==='attacks'&&off.d.expr==='D6+3','ofrece Command Re-roll');
seq=[4,2];g.rerollOffer=async()=>5; const n2=await g.attackCount({unit:u,model:u.models[0],weapon:w},{abil,halfRange:true},e);
assert.strictEqual(n2-n,3,'con repetición (5 en vez de 2)');
seq=[4,2];const n3=await g.attackCount({unit:u,model:u.models[0],weapon:w},{abil,halfRange:false},e);assert(n3<=n-2,'sin media distancia no suma el dado');
console.log('lote_rapidfire_d6 ok');})().catch(e=>{console.error(e);process.exit(1)});
