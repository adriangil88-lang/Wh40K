const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),U=require('../unit');const db=R.loadDB();
(async()=>{
const mk=(n,o,x,c)=>{const u=R.makeUnit(db,n,c?{owner:o,count:c}:{owner:o});u.location='battlefield';u.models.forEach((m,j)=>{m.x=x+j*0.6;m.y=10;m.onBattlefield=true;m.mods=m.mods||{}});return u;};
const gr=mk('GRETCHIN',0,10,10),rh=mk('RUNTHERD',0,8);
const g=new Game({units:[gr,rh],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>q==='useUnitAbility'?true:d();
g.attachUnits(gr,rh);UA.install(g);
const cnt=()=>U.alive(gr).filter(m=>/gretchin/i.test((m.label||'')+' '+(m.compName||''))).length;
const n0=cnt();assert(n0>=4,'4+ Gretchin: '+n0);g.round=1;g.dice.expr=()=>2;
gr.battleShocked=true;await g.trigger('battleShockFailed',gr);
assert.strictEqual(cnt(),n0-2,'D3=2 Gretchin destruidos');assert(!gr.battleShocked,'ya no en battle-shock');
gr.battleShocked=true;await g.trigger('battleShockFailed',gr);
assert.strictEqual(cnt(),n0-2,'una vez por ronda');assert(gr.battleShocked,'sigue en battle-shock');
g.round=2;await g.trigger('battleShockFailed',gr);assert.strictEqual(cnt(),n0-4,'nueva ronda: vuelve a funcionar');
console.log('lote474 ok');})().catch(x=>{console.error(x);process.exit(1)});
