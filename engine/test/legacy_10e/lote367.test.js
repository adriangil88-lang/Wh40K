const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),W=require('../weapons');const db=R.loadDB();
const mk=u=>{const g=new Game({units:[u],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};UA.install(g);return g;};
(async()=>{
{const u=R.makeUnit(db,'CHAOS TERMINATOR SQUAD',{owner:0});const g=mk(u);const n0=(g.activeEffects||[]).length;
 await g.trigger('darkPactMade',u);const e=g.activeEffects.find(x=>x.stratagem==='Despoilers');assert(e&&e.ops[0].what==='hit'&&e.duration==='phase','Despoilers al hacer Dark Pact');}
{const u=R.makeUnit(db,'SORCERER ON BIKE',{owner:0});const g=mk(u);await g.trigger('darkPactMade',u);
 const e=g.activeEffects.find(x=>x.stratagem==='Unholy Power');assert(e,'Unholy Power');const f=e.ops[0].cond.fn;
 const ps=u.models[0].weapons.find(w=>W.has(w,'PSYCHIC').length),no=u.models[0].weapons.find(w=>!W.has(w,'PSYCHIC').length);
 if(ps)assert(f(g,u,u.models[0],null,ps),'psíquica sí');if(no)assert(!f(g,u,u.models[0],null,no),'no psíquica no');}
console.log('lote367 ok');})().catch(e=>{console.error(e);process.exit(1)});
