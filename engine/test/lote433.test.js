const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{
const ep=R.makeUnit(db,'EPIDEMIUS',{owner:0}),en=R.makeUnit(db,'WRAITHBLADES',{owner:1});
[ep,en].forEach((u,i)=>{u.location='battlefield';u.models.forEach((m,j)=>{m.x=10+j+i*3;m.y=10;m.onBattlefield=true})});
const g=new Game({units:[ep,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>d();UA.install(g);
const kw=new Set(ep.models[0].keywords||[]);console.log('kw',kw.has('NURGLE'),kw.has('LEGIONES DAEMONICA'));
for(let i=0;i<7;i++){const m=en.models[i%en.models.length];m.killedByAtk={attackerUnit:ep,attModel:ep.models[0]};await g.trigger('modelDestroyed',m);}
console.log('tally',g._tallyPest);const cp0=g.players[0].cp;g.active=0;await g.trigger('startOfCommand',0);
console.log('cp',cp0,g.players[0].cp);
console.log('lote433 done');})().catch(x=>{console.error(x);process.exit(1)});
