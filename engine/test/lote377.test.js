const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{
const a=R.makeUnit(db,'TOR GARADON',{owner:0}),c=R.makeUnit(db,'CHAPLAIN ON BIKE',{owner:0}),e=R.makeUnit(db,'BOYZ',{owner:1});
a.models.forEach((m,i)=>{m.x=10+i;m.y=10});c.models.forEach((m,i)=>{m.x=12+i;m.y=12});e.models.forEach((m,i)=>{m.x=20+i;m.y=10});[a,c,e].forEach(u=>{u.location='battlefield'});
const g=new Game({units:[a,c,e],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,o,d)=>d();UA.install(g);await g.trigger('startOfBattle');
g.phase='shooting';g.active=0;await g.trigger('startOfShooting',0);assert(e.flags.noCover,'Signum Array: sin cobertura');
await g.trigger('unitSelectedToShoot',c,0);assert((g.activeEffects||[]).some(x=>x.target===c&&x.stratagem==='Catechism Of Fire'),'Catechism Of Fire');
console.log('lote377 ok');})().catch(e=>{console.error(e);process.exit(1)});
