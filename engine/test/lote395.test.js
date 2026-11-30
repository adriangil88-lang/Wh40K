const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{
const c=R.makeUnit(db,'CARNIFEXES',{owner:0}),k=R.makeUnit(db,'KROOT FARSTALKERS',{owner:0}),r=R.makeUnit(db,'RIPTIDE BATTLESUIT',{owner:0}),e=R.makeUnit(db,'BOYZ',{owner:1});
[c,k,r,e].forEach((u,i)=>{u.location='battlefield';u.models.forEach((m,j)=>{m.x=10+j;m.y=5+i*3;m.onBattlefield=true})});
const g=new Game({units:[c,k,r,e],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>d();UA.install(g);await g.trigger('startOfBattle');
assert((g.activeEffects||[]).some(x=>x.target===k&&x.stratagem==='Bounty Hunters'&&x.ops.length===2),'Bounty Hunters');
let sg=0;g.surgeMove=async()=>{sg++};g.phase='shooting';g.active=1;await g.trigger('unitSelectedToShoot',e,1);c.models[0].wounds-=1;await g.trigger('afterShooting',e,'ranged');assert.strictEqual(sg,1,'Blistering Assault');
g.phase='shooting';g.active=0;await g.trigger('unitSelectedToShoot',r,0);assert((g.activeEffects||[]).some(x=>x.target===r&&x.stratagem==='Nova Charge'),'Nova Charge');
console.log('lote395 ok');})().catch(e=>{console.error(e);process.exit(1)});
