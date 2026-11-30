const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),S=require('../strat');const db=R.loadDB();
(async()=>{
const b=R.makeUnit(db,'CTHONIAN BESERKS',{owner:0}),e=R.makeUnit(db,'BOYZ',{owner:1});
[b,e].forEach((u,i)=>{u.location='battlefield';u.models.forEach((m,j)=>{m.x=10+j;m.y=5+i*3;m.onBattlefield=true})});
const g=new Game({units:[b,e],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>d();UA.install(g);await g.trigger('startOfBattle');
g.phase='shooting';g.active=0;b.flags.hitUnits=new Set([e]);b.flags.hitWeps=new Map([[e,new Set(['Mole grenade launcher'])]]);
await g.trigger('afterShooting',b);assert(e.flags.noOverwatch,'marcada');
g.active=0;await g.trigger('startOfShooting');assert(!e.flags.noOverwatch,'liberada');
console.log('lote401 ok');})().catch(e=>{console.error(e);process.exit(1)});
