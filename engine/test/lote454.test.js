const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{
const rc=R.makeUnit(db,'RAVENWING COMMAND SQUAD',{owner:0}),ws=R.makeUnit(db,'WARPSMITH',{owner:0}),rr=R.makeUnit(db,'RED CORSAIRS RAIDERS',{owner:0}),en=R.makeUnit(db,'WRAITHBLADES',{owner:1});
[rc,ws,rr,en].forEach((u,i)=>{u.location='battlefield';u.models.forEach((m,j)=>{m.x=10+j;m.y=5+i*6;m.onBattlefield=true;m.mods=m.mods||{}})});
const g=new Game({units:[rc,ws,rr,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>d();UA.install(g);
const oc0=rr.models[0].prof.OC;g.active=0;g.turn=1;g.curAttacker=rr;await g.trigger('unitDestroyed',en);console.log('OC',oc0,rr.models[0].prof.OC);assert.strictEqual(rr.models[0].prof.OC,oc0+1,'OC +1');
rr.battleShocked=true;await g.trigger('endOfPhase');assert.strictEqual(rr.models[0].prof.OC,oc0,'OC revierte en battle-shock');
rc.models[0].label='RAVENWING APOTHECARY';rc.models.forEach(m=>{m.wounds=Math.max(1,m.prof.W-3)});const w0=rc.models.reduce((s,m)=>s+m.wounds,0);await g.trigger('startOfCommand',0);const w1=rc.models.reduce((s,m)=>s+m.wounds,0);console.log('heal',w0,w1);assert(w1>w0,'cura');
console.log('lote454 ok');})().catch(x=>{console.error(x);process.exit(1)});
