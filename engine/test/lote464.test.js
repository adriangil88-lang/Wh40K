const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{
const pl=R.makeUnit(db,'MASTERS OF THE MAELSTROM',{owner:0}),en=R.makeUnit(db,'WRAITHBLADES',{owner:1}),ps=R.makeUnit(db,'PSYCHOMANCER',{owner:0}),pd=R.makeUnit(db,'TEMPESTUS AQUILONS',{owner:0});
[pl,en,ps,pd].forEach((u,i)=>{u.location=i==3?'reserves':'battlefield';u.models.forEach((m,j)=>{m.x=10+j*0.5+(i==1?5:0);m.y=10+(i==2?8:0);m.onBattlefield=i!=3;m.mods=m.mods||{}})});
const g=new Game({units:[pl,en,ps,pd],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>q==='useOncePerBattle'?true:d();UA.install(g);
assert(pd.flags.meteoricDescent==='movement','precision drop');
g.active=0;g.turn=1;g.phase='movement';g.dice.d6=()=>5;const w0=en.models.reduce((s,m)=>s+(m.destroyed?0:m.wounds),0);await g.trigger('unitMoved',pl,'normal');const w1=en.models.reduce((s,m)=>s+(m.destroyed?0:m.wounds),0);console.log('Plunder',w0,w1);assert(w1<w0,'Plunder');
console.log('lote464 ok');})().catch(x=>{console.error(x);process.exit(1)});
