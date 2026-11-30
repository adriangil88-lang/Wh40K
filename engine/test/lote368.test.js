const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{
const n=R.makeUnit(db,'NEUROGAUNTS',{owner:0}),h=R.makeUnit(db,'HIVE TYRANT',{owner:0});
const g=new Game({units:[n,h],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};UA.install(g);
for(const u of [n,h]){u.location='battlefield';u.models.forEach(m=>{m.onBattlefield=true;});}
n.models.forEach((m,i)=>{m.x=10+i*0.1;m.y=10;});h.models.forEach(m=>{m.x=14;m.y=10;});
await g.trigger('startOfBattle');assert(n.keywords.includes('SYNAPSE'),'cerca de Synapse: la gana');
h.models.forEach(m=>{m.x=50;m.y=40;});await g.trigger('endOfPhase');assert(!n.keywords.includes('SYNAPSE'),'lejos: la pierde');
console.log('lote368 ok');})().catch(e=>{console.error(e);process.exit(1)});
