// Errata v1.7: Tactical Leader (una vez por ronda y ejército: ardid básico sobre esta unidad = −1 PC) y Defiler (Destroyer of Futures).
const assert=require('assert');const R=require('../roster'),{Game,strat}=require('../index');const db=R.loadDB();
(async()=>{
const a=R.makeUnit(db,'CANONESS',{owner:0}),b=R.makeUnit(db,'CANONESS WITH JUMP PACK',{owner:0}),e=R.makeUnit(db,'TRAITOR ENFORCER',{owner:1});
assert(a.sheet.rules.abilities.some(x=>x.name==='Tactical Leader'),'ficha actualizada');
const g=new Game({units:[a,b,e],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3});g.notify=async()=>{};g.ask=async(k,p,d,def)=>def?def():null;
const def=Object.assign({},strat.core.find(s=>s.name==='INSANE BRAVERY'));assert(def.name,'ardid básico');
def.apply=async()=>true;
g.players[0].cp=5;await strat.use(g,0,def,a,null,{});const d1=5-g.players[0].cp;
await strat.use(g,0,def,b,null,{});const d2=5-g.players[0].cp-d1;      // misma ronda: no se repite (por ejército)
assert.strictEqual(d1,Math.max(0,def.cp-1),'1ª vez −1 PC');assert.strictEqual(d2,def.cp,'2ª vez en la misma ronda: coste completo');
g.round++;const before=g.players[0].cp;await strat.use(g,0,def,b,null,{});assert.strictEqual(before-g.players[0].cp,Math.max(0,def.cp-1),'nueva ronda: vuelve a aplicar');
console.log('lote_tactical_leader ok');})().catch(e=>{console.error(e);process.exit(1)});
