const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),U=require('../unit');const db=R.loadDB();
(async()=>{const yv=R.makeUnit(db,'YVRAINE',{owner:0}),at=R.makeUnit(db,'ARTILLERY TEAM',{owner:0}),bh=R.makeUnit(db,'BANEHAMMER',{owner:0}),e1=R.makeUnit(db,'CALLIDUS ASSASSIN',{owner:1}),e2=R.makeUnit(db,'BATTLE SISTERS SQUAD',{owner:1}),e3=R.makeUnit(db,'BATTLE SISTERS SQUAD',{owner:1});
const g=new Game({units:[yv,at,bh,e1,e2,e3],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();UA.install(g);
const ins=JSON.stringify(g.unitAbilReport.installed);for(const n of ['Herald Of Ynnead','Remorseless Barrage','Tremor Quake'])assert(ins.includes(n),'falta '+n);
for(const u of g.units){u.location='battlefield';u.models.forEach((m,i)=>{m.onBattlefield=true;m.y=10;m.x=(u===e2?30:u===e3?32:u===e1?40:10)+i*0.2;});}
g.dice.twoD6=()=>2;
// Tremor Quake: e2 objetivo, e3 a <3" → ambos; e1 (no INFANTRY) lejos → no
const tc=bh.models[0].weapons.find(w=>/tremor/i.test(w.name));
await g.trigger('targetsSelected',bh,[e2],{}, [{weapon:tc,targets:[{unit:e2}]}]);
assert.strictEqual(e2.battleShocked,true);assert.strictEqual(e3.battleShocked,true,'INFANTRY a 3"');assert(!e1.battleShocked);
// Remorseless Barrage con arma indirecta
e2.battleShocked=false;e3.battleShocked=false;
const w=at.models[0].weapons.find(x=>(x.abilities||[]).some(a=>/indirect/i.test(String(a))));assert(w,'arma indirecta');
at.flags.hitUnits=new Set([e2]);at.flags.hitWeps=new Map([[e2,new Set([w.name])]]);
await g.trigger('afterShooting',at);assert.strictEqual(e2.battleShocked,true);
console.log('lote233 ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
