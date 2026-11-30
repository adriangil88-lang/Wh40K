const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{
const rv=R.makeUnit(db,'REIVER SQUAD',{owner:0}),en=R.makeUnit(db,'WRAITHBLADES',{owner:1}),lx=R.makeUnit(db,'LORD EXULTANT',{owner:0});
[rv,en,lx].forEach((u,i)=>{u.location='battlefield';u.models.forEach((m,j)=>{m.x=10+j*0.5+(i==1?3:i==2?30:0);m.y=10+(i==2?20:0);m.onBattlefield=true})});
const g=new Game({units:[rv,en,lx],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>q==='useOncePerBattle'?true:d();UA.install(g);
const oc0=en.models[0].prof.OC;await g.trigger('startOfCommand');
console.log('OC',oc0,(g.activeEffects||[]).filter(e=>e.target===en).length);assert((g.activeEffects||[]).some(e=>e.target===en&&!e.ended),'terror troops aplicado');
en.models.forEach(m=>m.x+=20);await g.trigger('endOfMovement');assert(!(g.activeEffects||[]).some(e=>e.target===en&&!e.ended),'retirado');
g.active=0;g.turn=1;g.phase='fight';await g.trigger('startOfFight');assert((g.activeEffects||[]).some(e=>e.target===lx&&!e.ended&&e.stratagem==='Euphoric Strikes'),'euphoric');
console.log('lote458 ok');})().catch(x=>{console.error(x);process.exit(1)});
