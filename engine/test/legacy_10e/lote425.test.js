const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),U=require('../unit');const db=R.loadDB();
(async()=>{
const h=R.makeUnit(db,'HARPY',{owner:0}),e=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});
[h,e].forEach(u=>u.location='battlefield');h.models.forEach(m=>{m.x=10;m.y=10;m.onBattlefield=true});e.models.forEach((m,j)=>{m.x=20;m.y=10+j*1.2;m.onBattlefield=true});
const g=new Game({units:[h,e],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};let pick=0;g.ask=async(q,p,o,d)=>q==='chooseAbilityOption'?o.options[pick]:d();UA.install(g);
g.active=1;g.phase='fight';g.turn=1;const w0=U.alive(e).reduce((s,m)=>s+m.wounds,0);g.dice.d6=()=>4;
await g.trigger('endOfPhase');const w1=U.alive(e).reduce((s,m)=>s+m.wounds,0);
console.log('heridas',w0,w1);assert(w1<w0,'seis D6 a 3+ causa mortales (6)');
pick=1;g.turn=2;const n0=g.units.length;g.dice.expr=()=>2;await g.trigger('endOfPhase');console.log('unidades',n0,g.units.length);assert(g.units.length>n0,'añade SPORE MINES');
console.log('lote425 ok');})().catch(x=>{console.error(x);process.exit(1)});
