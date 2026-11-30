const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),EF=require('../effects');const db=R.loadDB();
(async()=>{
const i=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:0});
const g=new Game({units:[i],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,o,d)=>d();UA.install(g);await g.trigger('startOfBattle');
const m=i.models.find(x=>x.weapons.some(w=>/bolt rifle/i.test(w.name))),w=m.weapons.find(w=>/bolt rifle/i.test(w.name)),n0=EF.attacksBonus(g,i,w,m);
await g.trigger('unitSelectedToShoot',i,0);
assert.strictEqual(EF.attacksBonus(g,i,w,m)-n0,2,'+2 A bolt rifle');assert(i.flags.singleTargetAll,'objetivo único');
console.log('lote376 ok');})().catch(e=>{console.error(e);process.exit(1)});
