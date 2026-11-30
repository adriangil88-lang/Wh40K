const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{
const gd=R.makeUnit(db,'GUARDIAN DEFENDERS',{owner:0}),sh=R.makeUnit(db,'SWOOPING HAWKS',{owner:0});
[gd,sh].forEach((u,i)=>{u.location='battlefield';u.models.forEach((m,j)=>{m.x=10+j;m.y=10+i*5;m.onBattlefield=true})});
const g=new Game({units:[gd,sh],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>d();UA.install(g);
assert(gd.flags.fleetOfFoot,'Fleet Of Foot');
g.turn=2;sh.flags.noExplosivesTurn=2;assert.strictEqual(await g.explosives(sh,0),false,'Explosives bloqueado');
console.log('lote445 ok');})().catch(x=>{console.error(x);process.exit(1)});
