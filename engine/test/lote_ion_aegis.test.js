// v1.7: Ion Aegis (Castellan/Valiant) e Infernal Aegis (Tyrant): FNP 6+ a ARMIGER / WAR DOG amigos a 6"
const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
const txt=db.find(u=>u.name==='KNIGHT CASTELLAN').rules.abilities.find(a=>a.name==='Ion Aegis').text;
assert(/Feel No Pain 6\+/.test(txt),'texto v1.7');
(async()=>{
const c=R.makeUnit(db,'KNIGHT CASTELLAN',{owner:0}),n={name:'ARMIGER HELVERIN'};
const arm=R.makeUnit(db,n.name,{owner:0}),e=R.makeUnit(db,'TRAITOR ENFORCER',{owner:1});
const g=new Game({units:[c,arm,e],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3});g.notify=async()=>{};UA.install(g);
c.models.forEach(m=>{m.x=20;m.y=20;});arm.models.forEach(m=>{m.x=26;m.y=20;});e.models.forEach(m=>{m.x=50;m.y=20;});
await g.trigger('startOfBattle');
assert(arm.models.some(m=>(m.mods||{}).fnp===6),'ARMIGER a ≤6" con FNP 6+');
arm.models.forEach(m=>{m.x=45;});await g.trigger('unitMoved',arm);
assert(!arm.models.some(m=>(m.mods||{}).fnp===6),'fuera de 6": sin FNP');
console.log('lote_ion_aegis ok');})().catch(e=>{console.error(e);process.exit(1)});
