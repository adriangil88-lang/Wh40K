const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),EF=require('../effects');const db=R.loadDB();
(async()=>{
const h=R.makeUnit(db,'HUNTA RIG',{owner:0}),b=R.makeUnit(db,'BOYZ',{owner:0}),e=R.makeUnit(db,'ELIMINATOR SQUAD',{owner:0});
[h,b,e].forEach((u,i)=>{u.location='battlefield';u.models.forEach((m,j)=>{m.x=10+j;m.y=10+i*3})});
const g=new Game({units:[h,b,e],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>d();UA.install(g);await g.trigger('startOfBattle');
const m=h.models.find(x=>x.weapons.some(w=>/butcha boyz/i.test(w.name))),w=m.weapons.find(w=>/butcha boyz/i.test(w.name));
const n0=EF.attacksBonus(g,h,w,m);b.embarkedIn=h;const n1=EF.attacksBonus(g,h,w,m);assert.strictEqual(n1-n0,Math.min(6,b.models.length),'+1 A por embarcado (máx 6)');
let moved=0;g.runMove=async()=>{moved++};g.phase='shooting';e.models[0].label='ELIMINATOR SERGEANT';e.models[0].weapons.push({name:'Instigator bolt carbine'});
await g.trigger('afterShooting',e,'ranged');assert.strictEqual(moved,1,'Normal move tras disparar');assert((g.activeEffects||[]).some(x=>x.target===e&&x.ops.some(o=>o.k==='unit.noCharge')),'sin cargas');
console.log('lote382 ok');})().catch(e=>{console.error(e);process.exit(1)});
