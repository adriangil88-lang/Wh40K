const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),EF=require('../effects');const db=R.loadDB();
(async()=>{
const v=R.makeUnit(db,'INVICTOR TACTICAL WARSUIT',{owner:0}),inc=R.makeUnit(db,'INCURSOR SQUAD',{owner:0}),e=R.makeUnit(db,'BOYZ',{owner:1});
[v,inc,e].forEach((u,k)=>{u.location='battlefield';u.models.forEach((m,j)=>{m.x=10+j;m.y=10+(u===e?25:k*2)})});
const g=new Game({units:[v,inc,e],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>d();UA.install(g);await g.trigger('startOfBattle');
let calls=0;EF.runShootNow=async(gg,job)=>{calls++;assert.strictEqual(job.onlyTarget,e)};g.phase='shooting';g.turn=2;g.lastShotTargets=new Set([inc]);
await g.trigger('afterShooting',e,'ranged');assert.strictEqual(calls,1,'Vanguard Support dispara');
await g.trigger('afterShooting',e,'ranged');assert.strictEqual(calls,1,'una vez por turno');
console.log('lote387 ok');})().catch(e=>{console.error(e);process.exit(1)});
