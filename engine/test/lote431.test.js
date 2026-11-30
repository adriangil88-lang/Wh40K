const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),U=require('../unit');const db=R.loadDB();
(async()=>{
const ie=R.makeUnit(db,'INFERNAL ENRAPTURESS',{owner:0}),dm=R.makeUnit(db,'DAEMONETTES',{owner:0}),bl=R.makeUnit(db,'BLOODLETTERS',{owner:0}),dh=R.makeUnit(db,'DOOMHAMMER',{owner:0});
[ie,dm,bl,dh].forEach((u,i)=>{u.location='battlefield';u.models.forEach((m,j)=>{m.x=10+j;m.y=5+i*6;m.onBattlefield=true})});
const g=new Game({units:[ie,dm,bl,dh],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>d();UA.install(g);g.attachUnits(dm,ie);
assert(bl.flags.forceDesperateOnEnemies&&dh.flags.alwaysHalfRange,'flags');
dm.models.filter(m=>!ie.models.includes(m)).slice(0,3).forEach(m=>{m.destroyed=true;m.wounds=0;m.onBattlefield=false});
const dead0=dm.models.filter(m=>m.destroyed).length;g.active=0;g.dice.expr=()=>2;await g.trigger('startOfCommand',0);
const dead1=dm.models.filter(m=>m.destroyed).length;console.log('muertos',dead0,dead1);assert(dead1<dead0,'devuelve modelos');
console.log('lote431 ok');})().catch(x=>{console.error(x);process.exit(1)});
