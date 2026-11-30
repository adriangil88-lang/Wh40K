const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),U=require('../unit');const db=R.loadDB();
(async()=>{
const v=R.makeUnit(db,'GRAND MASTER VOLDUS',{owner:0}),e=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});
[v,e].forEach(u=>u.location='battlefield');v.models.forEach((m,j)=>{m.x=10+j*1.5;m.y=10;m.onBattlefield=true});e.models.forEach((m,j)=>{m.x=11.4;m.y=10+j*1.2;m.onBattlefield=true});
const g=new Game({units:[v,e],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>d();UA.install(g);
const w0=U.alive(e).reduce((s,m)=>s+m.wounds,0);g.dice.d6=()=>4;g.dice.expr=()=>2;
await g.trigger('unitSelectedToFight',v,0);const w1=U.alive(e).reduce((s,m)=>s+m.wounds,0);
console.log('heridas antes/después',w0,w1);assert(w1<w0||U.alive(e).length<5,'Hammer Aflame causa mortales');
console.log('lote420 ok');})().catch(x=>{console.error(x);process.exit(1)});
