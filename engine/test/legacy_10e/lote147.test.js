const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
const sp=R.makeUnit(db,'SPORE MINES',{owner:0}),inf=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});
const g=new Game({units:[sp,inf],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};UA.install(g);
assert(sp.flags.bioMinefield);
sp.models.forEach(m=>{m.x=10;m.y=10;});inf.models.forEach(m=>{m.x=14;m.y=10;});
assert(g.bioMinefield(inf),'dentro de 6"');
inf.models.forEach(m=>{m.x=30;m.y=10;});assert(!g.bioMinefield(inf),'fuera de 6"');
console.log('lote147 ok');
{const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),assert=require('assert');const db=R.loadDB();
const gk=R.makeUnit(db,'GORKANAUT',{owner:0}),pt=R.makeUnit(db,'REVENANT TITAN',{owner:0});
const g=new Game({units:[gk,pt],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};UA.install(g);
assert.deepStrictEqual(gk.flags.mtm.excl,['MONSTER','VEHICLE']);assert.deepStrictEqual(pt.flags.mtm.excl,['TITANIC']);assert.strictEqual(pt.flags.mtm.terrain,4);console.log('mtm ok');}
