const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),E=require('../effects'),UA=require('../unitabil');const db=R.loadDB();
const a=R.makeUnit(db,'DEATHWATCH VETERANS',{owner:0}),imp=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1}),xen=R.makeUnit(db,'BIG MEK',{owner:1}),mek=R.makeUnit(db,'BIG MEK',{owner:0});
const g=new Game({units:[a,imp,xen,mek],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};UA.install(g);
const run=(u,t,w)=>{const atk={S:4,AP:0,D:1,skill:3,hitMod:0,woundMod:0};E.modifyAttack(g,u,t,w,atk,false,u.models[0]);return atk;};
const x=run(a,imp,{name:'Bolt rifle'}),y=run(a,xen,{name:'Bolt rifle'});
assert.strictEqual(x.rrHit,1,'re-roll 1 vs IMPERIUM');assert.strictEqual(y.rrHit,'all','re-roll todo vs xenos');
console.log('lote154 ok');
