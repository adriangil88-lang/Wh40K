const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),EF=require('../effects');const db=R.loadDB();
const cr=R.makeUnit(db,'CRISIS BATTLESUITS',{owner:0}),rip=R.makeUnit(db,'RIPTIDE BATTLESUIT',{owner:0}),cm=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:0});
const g=new Game({units:[cr,rip,cm],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};UA.install(g);
assert.ok(EF.eligible(cr,'shoot','fellback'),'Crisis elegible tras Fall Back');assert.ok(EF.eligible(rip,'shoot','fellback'),'Riptide elegible');assert.ok(!EF.eligible(cm,'shoot','fellback'),'otros no');
cr.models[1].wargear=['Battlesuit support system'];assert.ok(cr.flags.fellBackShooters(cr.models[1])&&!cr.flags.fellBackShooters(cr.models[0]));
console.log('lote165 ok');
