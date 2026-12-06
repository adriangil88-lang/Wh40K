const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
const k=R.makeUnit(db,'KOMMANDOS',{owner:0}),e=R.makeUnit(db,'BATTLE SISTERS SQUAD',{owner:1}),d=R.makeUnit(db,'CANOPTEK DOOMSTALKER',{owner:0}),l=R.makeUnit(db,'LORD',{owner:0}),kr=R.makeUnit(db,'KRIEG COMMAND SQUAD',{owner:0});
const g=new Game({units:[k,e,d,l,kr],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};UA.install(g);
const ins=JSON.stringify(g.unitAbilReport.installed);for(const n of ['Sneaky Gitz','Sentinel Construct',"The Lord's Will",'Grim Determination'])assert(ins.includes(n),'falta '+n);
assert.strictEqual(g.targetBanned(e,k,'shoot',{kind:'snap'}),true);assert.strictEqual(g.targetBanned(e,k,'shoot',{kind:'normal'}),false);assert.strictEqual(g.targetBanned(e,d,'shoot',{kind:'snap'}),false);
console.log('lote342 ok');