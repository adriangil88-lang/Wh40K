const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),E=require('../effects');const db=R.loadDB();
(async()=>{
const hb=R.makeUnit(db,'HURON BLACKHEART',{owner:0}),lg=R.makeUnit(db,'LEGIONARIES',{owner:0}),en=R.makeUnit(db,'WRAITHBLADES',{owner:1}),bs=R.makeUnit(db,'BOOMDAKKA SNAZZWAGON',{owner:1}),dm=R.makeUnit(db,'DEATHMARKS',{owner:0});
[hb,lg,en,bs,dm].forEach((u,i)=>{u.location='battlefield';u.models.forEach((m,j)=>{m.x=10+j*0.5+(i==1?3:i==2?30:i==3?20:0);m.y=10+(i>=2?20:0)+(i==4?10:0);m.onBattlefield=true;m.mods=m.mods||{}})});
const g=new Game({units:[hb,lg,en,bs,dm],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>d();UA.install(g);
await g.trigger('startOfCommand');
assert((g.activeEffects||[]).some(e=>e.target===lg&&/Lord Of Badab/.test(e.stratagem)&&!e.ended),'Lord Of Badab aura');
const bsm=(g.activeEffects||[]).some(e=>e.target===en&&/Billowing/.test(e.stratagem)&&!e.ended);console.log('Fumes sobre enemigo lejano (debe ser false):',bsm);assert(!bsm,'fuera de rango');
lg.models.forEach(m=>m.x+=30);await g.trigger('unitMoved',lg,'normal');assert(!(g.activeEffects||[]).some(e=>e.target===lg&&/Lord Of Badab/.test(e.stratagem)&&!e.ended),'aura retirada');
console.log('lote467 ok');})().catch(x=>{console.error(x);process.exit(1)});
