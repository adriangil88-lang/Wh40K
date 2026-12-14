// v1.7: «friendly … units more than 12" from that enemy unit have Stealth» (Skitarii Hunter Cohort, Recon Element, shrouded: Venomthropes/Prince of Darkness/Glamour)
const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),T=require('../terrain'),U=require('../unit'),UA=require('../unitabil');const db=R.loadDB();
const ab=n=>db.find(u=>u.name===n).rules.abilities.map(a=>a.name+'='+a.text).join('|');
assert(/more than 12" from that (enemy )?unit have Stealth/.test(ab('VENOMTHROPES')),'Foul Spores v1.7');
assert(/more than 12" from that (enemy )?unit have Stealth/.test(ab('DAEMON PRINCE OF CHAOS')),'Prince of Darkness v1.7');
const det=require('../detachments_raw.json').find(d=>d.name==='Skitarii Hunter Cohort');assert(/more than 12" from that enemy unit have Stealth/.test(det.rule),'detachment v1.7');
const a=R.makeUnit(db,'TRAITOR ENFORCER',{owner:0}),t=R.makeUnit(db,'VENOMTHROPES',{owner:1});
const g=new Game({units:[a,t],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3});g.notify=async()=>{};
const env={scenario:g.scenario||{areas:[],objectives:[],board:{w:60,h:44}}};
a.models.forEach(m=>{m.x=10;m.y=10;});t.models.forEach(m=>{m.x=40;m.y=10;});
const base=()=>T.hasCover(a.models[0],t,env,{});t.flags.stealthFar=false;const farOff=base();t.flags.stealthFar=true;assert.strictEqual(base(),true,'a >12": Stealth → cobertura');
t.models.forEach(m=>{m.x=18;m.y=10;});const nearOn=base();t.flags.stealthFar=false;assert.strictEqual(nearOn,base(),'a <12": el flag no cambia nada');
console.log('lote_stealth_far ok');
(async()=>{
// el aura «shrouded» de Venomthropes marca stealthFar a los TYRANIDS a 6"
const v=R.makeUnit(db,'VENOMTHROPES',{owner:0}),h=R.makeUnit(db,'HORMAGAUNTS',{owner:0}),e=R.makeUnit(db,'TRAITOR ENFORCER',{owner:1});
const g=new Game({units:[v,h,e],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3});g.notify=async()=>{};UA.install(g);
v.models.forEach((m,i)=>{m.x=20+i;m.y=20;});h.models.forEach((m,i)=>{m.x=24+i*0.5;m.y=20;});e.models.forEach(m=>{m.x=50;m.y=20;});
await g.trigger('startOfBattle');
assert(h.flags.stealthFar,'aura shrouded aplicada a Hormagaunts a ≤6"');
h.models.forEach(m=>{m.x=40;});await g.trigger('unitMoved',h);assert(!h.flags.stealthFar,'fuera de 6": sin shrouded');
console.log('lote_stealth_far (aura) ok');})().catch(e=>{console.error(e);process.exit(1)});
