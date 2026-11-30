const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{
const im=R.makeUnit(db,'IMOTEKH THE STORMLORD',{owner:0}),en=R.makeUnit(db,'WRAITHBLADES',{owner:1}),kr=R.makeUnit(db,'KNIGHT RUINATOR',{owner:0});
[im,en,kr].forEach((u,i)=>{u.location='battlefield';u.models.forEach((m,j)=>{m.x=10+j*0.5+(i==1?3:0);m.y=10+(i==2?25:0);m.onBattlefield=true;m.mods=m.mods||{}})});
const g=new Game({units:[im,en,kr],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>q==='useOncePerBattle'?true:d();UA.install(g);
g.active=0;g.turn=1;g.round=1;g.phase='command';g.dice.d6=()=>6;const w0=en.models.reduce((s,m)=>s+(m.destroyed?0:m.wounds),0);await g.trigger('endOfCommand');const w1=en.models.reduce((s,m)=>s+(m.destroyed?0:m.wounds),0);console.log('Storm',w0,w1);assert(w1<w0,'Lord Of The Storm');
await g.trigger('startOfRound');assert((g.activeEffects||[]).some(e=>e.stratagem==='Methodical Destruction'&&!e.ended),'victim elegida');
console.log('lote462 ok');})().catch(x=>{console.error(x);process.exit(1)});
