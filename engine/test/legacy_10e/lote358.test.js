const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{
for(const [ln,a] of [['COMMANDER IN ENFORCER BATTLESUIT','Enforcer Commander'],['BIOLOGUS PUTRIFIER','Foul Infusion'],['AESTRED THURGA AND AGATHAE DOLAN','Auto-Tapestry Of The Emperor’s Judgement']]){
const l=R.makeUnit(db,ln,{owner:0}),b=R.makeUnit(db,'DARK COMMUNE',{owner:0});const g=new Game({units:[l,b],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};UA.install(g);
const e=g.activeEffects.find(x=>x.stratagem===a);assert(e,'efecto '+a);assert(e.target!==l&&e.target!==b,'sin anfitrión no aplica');
g.attachUnits(b,l);await g.trigger('startOfBattle');assert.strictEqual(e.target,b,'anfitrión '+a);}
console.log('lote358 ok');})().catch(e=>{console.error(e);process.exit(1)});
