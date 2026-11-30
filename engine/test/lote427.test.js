const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),U=require('../unit');const db=R.loadDB();
(async()=>{
const dp=R.makeUnit(db,'DAEMON PRINCE OF TZEENTCH',{owner:0}),ah=R.makeUnit(db,'AHRIMAN',{owner:0});
[dp,ah].forEach(u=>u.location='battlefield');dp.models.forEach(m=>{m.x=10;m.y=10;m.onBattlefield=true});ah.models.forEach(m=>{m.x=15;m.y=10;m.onBattlefield=true});
const g=new Game({units:[dp,ah],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>d();UA.install(g);
console.log('ahriman habs',ah.sheet.rules.abilities.map(a=>a.name).filter(n=>/cabal/i.test(n)));
const m=ah.models[0];m.destroyed=true;await g.trigger('modelDestroyed',m);
console.log('snareBonus',dp.models[0].snareBonus);
assert.strictEqual(dp.models[0].snareBonus,1,'+1 al test de Ritual');
console.log('lote427 ok');})().catch(x=>{console.error(x);process.exit(1)});
