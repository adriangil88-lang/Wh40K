const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{
const v=R.makeUnit(db,'VENOMTHROPES',{owner:0}),m=R.makeUnit(db,'MALANTHROPE',{owner:0}),t=R.makeUnit(db,'TERMAGANTS',{owner:0}),k=R.makeUnit(db,'TRIUMPH OF SAINT KATHERINE',{owner:0});
[v,m,t].forEach((u,i)=>{u.location='battlefield';u.models.forEach((x,j)=>{x.x=10+j*1.2;x.y=5+i*0.3;x.onBattlefield=true})});t.models.forEach((x,j)=>{x.x=10+j*1.2;x.y=5+8});
const g=new Game({units:[v,m,t,k],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>d();UA.install(g);await g.trigger('startOfBattle');
const has=x=>(g.activeEffects||[]).some(e=>e.target===x&&/Foul Spores/.test(e.stratagem)&&!e.ended);
assert(!has(t),'Termagants a 8" quedan fuera del radio 6"');
g.attachUnits(v,m);await g.trigger('startOfTurn');await g.trigger('startOfCommand');assert(v.flags.foulSporesRange===9,'rango 9"');assert(has(t),'Termagants a 8" dentro con radio 9"');
assert(k.flags.solemnProcession===true,'Solemn Procession');
console.log('lote413 ok');})().catch(e=>{console.error(e);process.exit(1)});
