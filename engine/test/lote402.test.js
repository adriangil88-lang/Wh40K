const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),U=require('../unit');const db=R.loadDB();
(async()=>{
const o=R.makeUnit(db,'ONAGER DUNECRAWLER',{owner:0}),bl=R.makeUnit(db,'SKITARIT RANGERS',{owner:0}),e=R.makeUnit(db,'BOYZ',{owner:1});
[o,bl,e].forEach(u=>{u.location='battlefield';u.models.forEach((m,j)=>{m.x=10+j;m.y=(u===e?25:5);m.onBattlefield=true})});
const g=new Game({units:[o,bl,e],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o2,d)=>d();UA.install(g);await g.trigger('startOfBattle');
assert(bl.models.some(m=>m.prof.InSvR===4),'Emanatus da 4++ a distancia');
console.log('lote402 ok');})().catch(e=>{console.error(e);process.exit(1)});
