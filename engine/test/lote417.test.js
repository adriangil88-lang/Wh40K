const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),U=require('../unit');const db=R.loadDB();
(async()=>{
const a=R.makeUnit(db,'LORD ON JUGGERNAUT',{owner:0}),e=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});
[a,e].forEach(u=>u.location='battlefield');
a.models.forEach((m,j)=>{m.x=10;m.y=10+j*3;m.onBattlefield=true});e.models.forEach((m,j)=>{m.x=12.2+ (j?20:0);m.y=10;m.onBattlefield=true});
const g=new Game({units:[a,e],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>d();UA.install(g);
await g.trigger('unitSelectedToFight',a,0);assert(a.flags.crushAll,'flag activada');
await g.trigger('afterFight',a);assert(!a.flags.crushAll,'flag limpiada');
console.log('lote417 ok');})().catch(x=>{console.error(x);process.exit(1)});
