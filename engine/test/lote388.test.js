const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),U=require('../unit');const db=R.loadDB();
(async()=>{
const w=R.makeUnit(db,'WURRBOY',{owner:0}),e=R.makeUnit(db,'BOYZ',{owner:1});
[w,e].forEach((u,k)=>{u.location='battlefield';u.models.forEach((m,j)=>{m.x=10+j;m.y=10+k*8})});
const g=new Game({units:[w,e],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>d();UA.install(g);await g.trigger('startOfBattle');
g.dice.d6=()=>4;await g.trigger('startOfCommand',1);assert(e.flags.confrazzled,'confrazzled');
const h=U.bsHooks.find(x=>x.game===g&&x.mod);assert.strictEqual(h.mod(e),-2,'-2 a tests');
await g.trigger('startOfCommand',0);assert(e.flags.confrazzled,'no se quita en mi propia fase de Mando');
g.dice.d6=()=>1;await g.trigger('startOfCommand',1);assert(!e.flags.confrazzled,'se quita al inicio de la siguiente fase de Mando rival');
console.log('lote388 ok');})().catch(e=>{console.error(e);process.exit(1)});
