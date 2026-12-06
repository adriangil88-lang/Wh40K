const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),U=require('../unit');const db=R.loadDB();
(async()=>{
const w=R.makeUnit(db,'YNNARI WYCHES',{owner:0}),s=R.makeUnit(db,'YNNARI SUCCUBUS',{owner:0}),e=R.makeUnit(db,'BOYZ',{owner:1});
[w,s,e].forEach((u,i)=>{u.location='battlefield';u.models.forEach((m,j)=>{m.x=10+j;m.y=5+i*3;m.onBattlefield=true})});
const g=new Game({units:[w,s,e],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>d();UA.install(g);await g.trigger('startOfBattle');
assert(w.flags.forceDesperateOnEnemies&&w.flags.hazardMinusShocked,'No Escape');
s.models.forEach(m=>{m.wounds=m.prof.W});if(s.models.length>1)s.models[s.models.length-1].destroyed=true;else s.models[0].wounds=1;
g.turn=2;await g.trigger('startOfFight');
if(U.strengthState(s).belowStart)assert(s.flags.fightsFirstUntil==='2:fight','Fights First');
console.log('lote399 ok');})().catch(e=>{console.error(e);process.exit(1)});
