const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{
const l=R.makeUnit(db,'LORD ON JUGGERNAUT',{owner:0}),b=R.makeUnit(db,'BLOODLETTERS',{owner:0});
[l,b].forEach((u,i)=>{u.location='battlefield';u.models.forEach((m,j)=>{m.x=10+j;m.y=5+i*3;m.onBattlefield=true})});
const g=new Game({units:[l,b],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>d();UA.install(g);
g.attachUnits(b,l);await g.trigger('startOfBattle');
assert(b.models.every(m=>m.prof.M===10),'M=10 en bodyguard');
const host=g.units.find(h=>h!==l&&(h.components||[]).some(c=>c.unit===l));assert(host.flags.moveThrough===true,'atraviesa terreno');
console.log('lote406 ok');})().catch(e=>{console.error(e);process.exit(1)});
