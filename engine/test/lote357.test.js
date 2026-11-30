const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),U=require('../unit');const db=R.loadDB();
(async()=>{
{const u=R.makeUnit(db,'RENDMASTER ON BLOOD THRONE',{owner:0});const g=new Game({units:[u],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};UA.install(g);
assert(JSON.stringify(g.unitAbilReport.installed).includes('Champion Slayer'));assert(g.activeEffects.some(e=>e.stratagem==='Champion Slayer'&&e.ops.length>0));}
{const u=R.makeUnit(db,'CULTIST FIREBRAND',{owner:0}),b=R.makeUnit(db,'DARK COMMUNE',{owner:0});const g=new Game({units:[u,b],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};UA.install(g);
assert(JSON.stringify(g.unitAbilReport.installed).includes('Fiery Faith'));assert(!u.flags.rrLeadership&&!b.flags.rrLeadership,'sin anfitrión no aplica');
g.attachUnits(b,u);await g.trigger('startOfBattle');assert(b.flags.rrLeadership,'flag en anfitrión');
let n2=0;const d={twoD6:()=>(n2++===0?2:12)};const r=U.leadershipRoll(b,d);assert(r.success&&r.rerolled===2,'reroll Ld');}
console.log('lote357 ok');})().catch(e=>{console.error(e);process.exit(1)});
