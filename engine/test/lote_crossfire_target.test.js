// v1.7 Crossfire (Achilles Ridgerunners): la unidad enemiga elegida es la que fue objetivo de las armas a distancia (no la impactada)
const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
const a=R.makeUnit(db,'ACHILLES RIDGERUNNERS',{owner:0}),f=R.makeUnit(db,'ACOLYTE HYBRIDS WITH AUTOPISTOLS',{owner:0}),e=R.makeUnit(db,'TRAITOR ENFORCER',{owner:1});
assert(/targeted by one or more ranged weapons this model has/.test(a.sheet.rules.abilities.find(x=>x.name==='Crossfire').text));
const g=new Game({units:[a,f,e],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3});g.notify=async()=>{};UA.install(g);
(async()=>{await g.trigger('startOfBattle');g.phase='shooting';g.active=0;
[a,f,e].forEach(x=>{x.location='battlefield';x.models.forEach(m=>{m.onBattlefield=true;});});e.flags.attackedBy=new Map([[a,g.turn+':'+g.phase]]);a.flags.hitUnits=new Set();   // objetivo pero sin impactos
const n0=(g.activeEffects||[]).length;await g.trigger('afterShooting',a);
assert((g.activeEffects||[]).length>n0,'Crossfire se aplica aunque no haya impactos');
console.log('lote_crossfire_target ok');})().catch(x=>{console.error(x);process.exit(1)});
