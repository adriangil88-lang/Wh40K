const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),U=require('../unit');const db=R.loadDB();
(async()=>{
const dp=R.makeUnit(db,'DAEMON PRINCE OF TZEENTCH',{owner:0}),ts=R.makeUnit(db,'TERVIGON',{owner:0}),tg=R.makeUnit(db,'TERMAGANTS',{owner:0}),can=R.makeUnit(db,'CANONESS',{owner:0}),sg=R.makeUnit(db,'SAGITTARUM CUSTODIANS',{owner:0}),e=R.makeUnit(db,'BOYZ',{owner:1});
const us=[dp,ts,tg,can,sg,e];us.forEach((u,i)=>{u.location='battlefield';u.models.forEach((m,j)=>{m.x=10+j*1.2;m.y=(u===e?40:5+i*0.2);m.onBattlefield=true})});
tg.models.forEach((m,j)=>{m.y=5+j*0.1});
const g=new Game({units:us,scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>q==='useOncePerBattle'&&o.ability==='The Emperor\'s Grace'?true:d();UA.install(g);await g.trigger('startOfBattle');
assert((g.activeEffects||[]).some(x=>x.target===tg&&/Brood Progenitor/.test(x.stratagem)&&!x.ended),'Brood Progenitor aura a TERMAGANTS');
g.phase='shooting';g.active=0;await g.trigger('startOfShooting');
assert((g.activeEffects||[]).some(x=>x.target===can&&/Emperor/.test(x.stratagem)),'Emperor\'s Grace');
sg.flags.hitUnits=new Set([e]);await g.trigger('afterShooting',sg);
assert((g.activeEffects||[]).some(x=>x.target===e&&/Saturation/.test(x.stratagem)),'Saturation Volleys suprime');
g.active=0;await g.trigger('startOfTurn');assert(!(g.activeEffects||[]).some(x=>x.target===e&&/Saturation/.test(x.stratagem)&&!x.ended),'se retira al inicio de mi turno');
console.log('lote410 ok');})().catch(e=>{console.error(e);process.exit(1)});
