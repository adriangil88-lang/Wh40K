const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{
const wl=R.makeUnit(db,'WRAITHLORD',{owner:0}),fs=R.makeUnit(db,'FARSEER',{owner:0});
[wl,fs].forEach((u,i)=>{u.location='battlefield';u.models.forEach((m,j)=>{m.x=10+j+i*6;m.y=10;m.onBattlefield=true})});
const g=new Game({units:[wl,fs],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>d();UA.install(g);
assert(U=require('../unit').unitKeywords(fs).has('PSYKER'),'psyker');
await g.trigger('endOfCommand',0);assert.strictEqual(wl.models[0].prof.Ld,6,'Ld 6');
fs.models.forEach(m=>{m.x=40});await g.trigger('unitMoved',fs,'normal');assert.strictEqual(wl.models[0].prof.Ld,8,'revertido');
console.log('lote443 ok');})().catch(x=>{console.error(x);process.exit(1)});
