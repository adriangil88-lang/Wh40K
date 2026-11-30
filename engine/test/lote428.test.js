const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),U=require('../unit');const db=R.loadDB();
(async()=>{
const g1=R.makeUnit(db,'GREAT UNCLEAN ONE',{owner:0}),pb=R.makeUnit(db,'PLAGUEBEARERS',{owner:0}),far=R.makeUnit(db,'PLAGUEBEARERS',{owner:0});
[g1,pb,far].forEach(u=>u.location='battlefield');g1.models.forEach(m=>{m.x=10;m.y=10;m.onBattlefield=true});pb.models.forEach((m,j)=>{m.x=14;m.y=10+j;m.onBattlefield=true});far.models.forEach((m,j)=>{m.x=40;m.y=10+j;m.onBattlefield=true});
const T0=[g1,pb,far].map(u=>u.models[0].prof.T);
const g=new Game({units:[g1,pb,far],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>d();UA.install(g);await g.trigger('startOfBattle');
assert.strictEqual(g1.models[0].prof.T,T0[0]+1,'el propio modelo recibe T+1');assert.strictEqual(pb.models[0].prof.T,T0[1]+1,'unidad cercana T+1');assert.strictEqual(far.models[0].prof.T,T0[2],'unidad lejana sin cambio');
pb.models.forEach(m=>{m.x=30});await g.trigger('unitMoved',pb);assert.strictEqual(pb.models[0].prof.T,T0[1],'se pierde al alejarse');
console.log('lote428 ok');})().catch(x=>{console.error(x);process.exit(1)});
