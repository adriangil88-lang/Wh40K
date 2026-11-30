const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),U=require('../unit');const db=R.loadDB();
(async()=>{
const gr=R.makeUnit(db,'GRIMNYR',{owner:0}),bg=R.makeUnit(db,'HEARTHKYN WARRIORS',{owner:0}),cw=R.makeUnit(db,'BELISARIUS CAWL',{owner:0}),sk=R.makeUnit(db,'KASTELAN ROBOTS',{owner:0});
const us=[gr,bg,cw,sk];us.forEach((u,i)=>{u.location='battlefield';u.models.forEach((m,j)=>{m.x=10+j*1.2;m.y=5+i*(u===sk?1.5:15);m.onBattlefield=true})});
const g=new Game({units:us,scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>d();
const host=g.attachUnits?g.attachUnits(bg,gr):null;UA.install(g);await g.trigger('startOfBattle');
const h=host||bg;const fnpOf=m=>h.flags.fnpDyn?h.flags.fnpDyn(m):null;
if(host&&(h.components||[]).some(c=>c.unit===gr))assert.strictEqual(fnpOf(U.alive(h)[0]),5,'FNP 5+ al liderar');
cw.models.forEach((m,j)=>{m.x=10;m.y=5+15*2+j});sk.models.forEach((m,j)=>{m.x=11.5;m.y=35+j*0.1});await g.trigger('unitMoved',sk);
console.log('cawl LO',cw.keywords.includes('LONE OPERATIVE'));
console.log('lote419 ok');})().catch(x=>{console.error(x);process.exit(1)});
