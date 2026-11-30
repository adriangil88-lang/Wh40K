const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),E=require('../effects');const db=R.loadDB();
const a=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:0}),t1=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1}),t2=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});
const g=new Game({units:[a,t1,t2],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});
g.oathTarget={0:t1};
const eff={ops:[{k:'atk.rr',scope:'all',what:'hit',v:'all',cond:{oath:true}},{k:'atk.mod',scope:'all',stat:'to wound',n:1,cond:{oath:true}}],target:a,player:0,undo:[],duration:'nextCommand',turn:1};(g.activeEffects||=[]).push(eff);E.applyOps(g,eff);
const run=t=>{const atk={S:4,AP:0,D:1,skill:3,hitMod:0,woundMod:0};E.modifyAttack(g,a,t,{name:'Bolt rifle'},atk,false,a.models[0]);return atk;};
const x=run(t1),y=run(t2);
assert.strictEqual(x.woundMod,1);assert.strictEqual(y.woundMod||0,0);assert(x.rrHit&&!y.rrHit,'re-roll hit solo vs Oath target');
console.log('lote138 ok');
