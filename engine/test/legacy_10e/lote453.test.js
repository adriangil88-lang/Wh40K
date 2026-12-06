const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{
const ds=R.makeUnit(db,'DEATHSHROUD TERMINATORS',{owner:0}),mu=R.makeUnit(db,'MUTILATORS',{owner:0}),ps=R.makeUnit(db,'POSSESSED',{owner:0});let ld;
for(const n of ['TYPHUS'])try{ld=R.makeUnit(db,n,{owner:0});break}catch(e){}
[ds,mu,ps,ld].forEach((u,i)=>{u.location='battlefield';u.models.forEach((m,j)=>{m.x=10+j;m.y=10+i*5;m.onBattlefield=true;m.mods=m.mods||{}})});
const g=new Game({units:[ds,mu,ps,ld],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>q==='useOncePerBattle'?true:d();UA.install(g);
assert.strictEqual(mu.flags.lingerOnDeath,4);
g.attachUnits(ds,ld);await g.trigger('startOfCommand',0);const ch=ds.models[ds.models.length-1];console.log('ch fnp',ch&&ch.mods.fnp);assert(ch&&ch.mods.fnp===4,'FNP 4+ al líder');
g.active=0;g.phase='shooting';g.turn=1;await g.trigger('darkPactMade',ps);assert((g.activeEffects||[]).some(e=>e.stratagem==='Unholy Bloodshed'),'Unholy Bloodshed');
console.log('lote453 ok');})().catch(x=>{console.error(x);process.exit(1)});
