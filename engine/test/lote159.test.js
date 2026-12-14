const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),E=require('../effects'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{const cel=R.makeUnit(db,'CELESTIAN INSIDIANTS',{owner:0}),jun=R.makeUnit(db,'JUNITH ERUITA',{owner:0}),e1=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1}),e2=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});
jun.sheet.rules.abilities.push({name:"Fiery Conviction",text:"If this model is on the battlefield at the start of your Command phase, you can choose one of the following:\n\u2022 Discard 1 Miracle dice and gain 1CP.\n\u2022 Take a Leadership test for this model, if that test is passed, gain 1CP."});   // v1.7 sustituyó esta habilidad en los datos: se inyecta para seguir probando la mecánica
const g=new Game({units:[cel,jun,e1,e2],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();UA.install(g);
[cel,jun,e1,e2].forEach(u=>{u.location='battlefield';});
g.round=1;await g.trigger('startOfRound');assert.strictEqual(cel.quarry,e1);
const run=t=>{const atk={S:4,AP:0,D:1,skill:3,hitMod:0,woundMod:0};E.modifyAttack(g,cel,t,{name:'Bolt',range:'24"'},atk,false,cel.models[0]);return atk;};
assert.ok(run(e1).rrHit&&!run(e2).rrHit,'rr solo vs presa');
g.players[0].miracle=[4];g.players[0].cp=0;await g.trigger('startOfCommand',0);assert.strictEqual(g.players[0].cp,1);assert.strictEqual(g.players[0].miracle.length,0);
console.log('lote159 ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
