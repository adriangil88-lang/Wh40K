const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{
const w=R.makeUnit(db,'WULFEN',{owner:0}),t=R.makeUnit(db,'TERVIGON',{owner:0}),tg=R.makeUnit(db,'TERMAGANTS',{owner:0}),c=R.makeUnit(db,'CTHONIAN BESERKS',{owner:0});
[w,t,tg,c].forEach((u,i)=>{u.location='battlefield';u.models.forEach((m,j)=>{m.x=10+j;m.y=5+i*3;m.onBattlefield=true})});
const g=new Game({units:[w,t,tg,c],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>d();UA.install(g);await g.trigger('startOfBattle');
assert(w.flags.forceDesperateOnEnemies&&w.flags.hazardMinusShocked,'Savage Frenzy');
assert.strictEqual(c.flags.lingerOnDeath,4,'Cyberstimms');
const dead=tg.models.slice(0,5);dead.forEach(m=>{m.destroyed=true});const before=tg.models.filter(m=>!m.destroyed).length;
g.dice.expr=()=>4;await g.trigger('startOfCommand',0);const after=tg.models.filter(m=>!m.destroyed).length;assert(after>before,'Spawn Termagants devuelve modelos: '+before+'→'+after);
console.log('lote392 ok');})().catch(e=>{console.error(e);process.exit(1)});
