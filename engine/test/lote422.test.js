const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),U=require('../unit');const db=R.loadDB();
(async()=>{
const f=R.makeUnit(db,'FLASH GITZ',{owner:0}),near=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1}),far=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});
[f,near,far].forEach(u=>u.location='battlefield');f.models.forEach((m,j)=>{m.x=10;m.y=10+j;m.onBattlefield=true});near.models.forEach((m,j)=>{m.x=20;m.y=10+j;m.onBattlefield=true});far.models.forEach((m,j)=>{m.x=40;m.y=10+j;m.onBattlefield=true});
const g=new Game({units:[f,near,far],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>d();UA.install(g);
const m=f.models[0],w=m.weapons.find(x=>/snazzgun/i.test(x.name));assert(w,'tiene snazzgun');
await g.trigger('targetsSelected',f,[far],{},[{model:m,weapon:w,targets:[{unit:far}]}]);assert.notStrictEqual(w.A,4,'no es el más cercano');
await g.trigger('targetsSelected',f,[near],{},[{model:m,weapon:w,targets:[{unit:near}]}]);assert.strictEqual(w.A,4,'A=4 al más cercano');
await g.trigger('endOfPhase');assert.notStrictEqual(w.A,4,'se restaura');
console.log('lote422 ok');})().catch(x=>{console.error(x);process.exit(1)});
