const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{
const ul=R.makeUnit(db,'ULRIK THE SLAYER',{owner:0}),n=R.makeUnit(db,'NEUROTYRANT',{owner:0}),t=R.makeUnit(db,'TERMAGANTS',{owner:0}),e=R.makeUnit(db,'RIPTIDE BATTLESUIT',{owner:1});
[ul,n,t,e].forEach((u,i)=>{u.location='battlefield';u.models.forEach((m,j)=>{m.x=10+j;m.y=5+i*3;m.onBattlefield=true})});
const g=new Game({units:[ul,n,t,e],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>d();UA.install(g);await g.trigger('startOfBattle');
g.round=1;await g.trigger('startOfRound',1);assert((g.activeEffects||[]).some(x=>x.target===ul&&x.stratagem==='Slayer’s Oath'&&x.ops[0].k==='atk.ignoreMods'),'Slayer’s Oath');
await g.trigger('startOfCommand',0);assert(t.flags.alwaysSynapse,'Neuroloids: Synapse siempre');
await g.trigger('startOfCommand',0);assert(t.flags.alwaysSynapse,'se vuelve a elegir al inicio del Mando');
console.log('lote396 ok');})().catch(e=>{console.error(e);process.exit(1)});
