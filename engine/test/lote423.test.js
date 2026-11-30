const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),U=require('../unit');const db=R.loadDB();
(async()=>{
const a=R.makeUnit(db,'ARKANYST EVALUATOR',{owner:0}),e=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});
[a,e].forEach(u=>u.location='battlefield');a.models.forEach((m,j)=>{m.x=10;m.y=10;m.onBattlefield=true});e.models.forEach((m,j)=>{m.x=20;m.y=10+j;m.onBattlefield=true});
const g=new Game({units:[a,e],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>q==='chooseAbilityOption'?'2':q==='useUnitAbility'?true:d();UA.install(g);
g.active=0;g.turn=1;g.phase='shooting';g.players[0].res={YP:3};
await g.trigger('unitSelectedToShoot',a,0);assert.strictEqual(g.players[0].res.YP,2,'gasta 1 YP');
e.models.forEach(m=>{m.destroyed=true;m.killedByAtk={attackerUnit:a}});await g.trigger('unitDestroyed',e);
await g.trigger('afterShooting',a);assert.strictEqual(g.players[0].res.YP,4,'gana 2 YP');
console.log('lote423 ok');})().catch(x=>{console.error(x);process.exit(1)});
