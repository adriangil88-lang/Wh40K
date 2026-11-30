const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),U=require('../unit');const db=R.loadDB();
(async()=>{
const zo=R.makeUnit(db,'ZOANTHROPES',{owner:0}),en=R.makeUnit(db,'WRAITHBLADES',{owner:1}),sq=R.makeUnit(db,'RUKKATRUKK SQUIGBUGGIES',{owner:0});
[zo,en,sq].forEach((u,i)=>{u.location='battlefield';u.models.forEach((m,j)=>{m.x=10+j*0.5+(i==1?3:0);m.y=10+(i==2?8:0);m.onBattlefield=true;m.mods=m.mods||{}})});
const g=new Game({units:[zo,en,sq],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>d();UA.install(g);
const names=zo.models.map(m=>m.name||(m.prof&&m.prof.name));console.log(names.join(','));
const w0=U.alive(en).reduce((s,m)=>s+m.wounds,0);
await g.trigger('battleShockFailed',en);
const w1=U.alive(en).reduce((s,m)=>s+m.wounds,0);
assert(w1<w0,'Spirit Leech causa mortales');
sq.flags.hitUnits=new Set([en]);sq.flags.hitWeps=new Map([[en,new Set(['Squig launcha'])]]);g.active=0;g.phase='shooting';await g.trigger('afterShooting',sq);
assert(en.flags.suppressed,'Squig Barrage suprime');
console.log('lote472 ok');})().catch(x=>{console.error(x);process.exit(1)});
