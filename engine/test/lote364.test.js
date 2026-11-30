const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{
const s=R.makeUnit(db,'THE SANGUINOR',{owner:0}),f=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:0}),far=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:0});
const g=new Game({units:[s,f,far],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};UA.install(g);
for(const u of [s,f,far]){u.location='battlefield';u.models.forEach(m=>{m.onBattlefield=true;});}
s.models.forEach(m=>{m.x=10;m.y=10;});f.models.forEach((m,i)=>{m.x=15+i*0.1;m.y=10;});far.models.forEach((m,i)=>{m.x=45;m.y=30;});
await g.trigger('startOfBattle');
assert(f.flags.rrLeadership,'cerca: repite Liderazgo');assert(!far.flags.rrLeadership,'lejos: no');
console.log('lote364 ok');})().catch(e=>{console.error(e);process.exit(1)});
