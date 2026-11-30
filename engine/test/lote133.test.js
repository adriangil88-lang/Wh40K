const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),E=require('../effects');const db=R.loadDB();
const a=R.makeUnit(db,'TERMINATOR ASSAULT SQUAD',{owner:0}),inf=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1}),veh=R.makeUnit(db,'RHINO',{owner:1});
const g=new Game({units:[a,inf,veh],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};UA.install(g);
const run=(t,wn)=>{const atk={S:4,AP:0,D:1,skill:3,hitMod:0};E.modifyAttack(g,a,t,{name:wn},atk,true,a.models[0]);return atk.sustained||0;};
assert.strictEqual(run(inf,'Lightning claw'),0);   // no cargó
g.tf(a).charged=true;
assert.strictEqual(run(inf,'Lightning claw'),1);
assert.strictEqual(run(veh,'Lightning claw'),0);
assert.strictEqual(run(veh,'Thunder hammer'),1);
assert.strictEqual(run(inf,'Thunder hammer'),0);
console.log('lote133 ok');
