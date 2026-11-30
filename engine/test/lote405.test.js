const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),U=require('../unit');const db=R.loadDB();
(async()=>{
const s=R.makeUnit(db,'TZAANGOR SHAMAN',{owner:0}),b=R.makeUnit(db,'TZAANGORS',{owner:0});
[s,b].forEach((u,i)=>{u.location='battlefield';u.models.forEach((m,j)=>{m.x=10+j;m.y=5+i*3;m.onBattlefield=true})});
const g=new Game({units:[s,b],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>d();UA.install(g);
g.attachUnits(b,s);await g.trigger('startOfBattle');
const host=g.units.find(h=>h!==s&&(h.components||[]).some(c=>c.unit===s));const n0=U.alive(b).length;
g.ask=async(q,p,o,d)=>q==='useUnitAbility'?true:d();g.phase='shooting';g.active=0;await g.trigger('unitSelectedToShoot',host,0);
assert(U.alive(b).length===n0-1,'un bodyguard destruido');assert((g.activeEffects||[]).some(x=>x.stratagem==='Sacrificial Blessing'),'efecto');
console.log('lote405 ok');})().catch(e=>{console.error(e);process.exit(1)});
