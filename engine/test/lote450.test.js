const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{
const so=R.makeUnit(db,'SOLITAIRE',{owner:0}),bs=R.makeUnit(db,'BANESWORD',{owner:0}),en=R.makeUnit(db,'WRAITHBLADES',{owner:1});
[so,bs,en].forEach((u,i)=>{u.location='battlefield';u.models.forEach((m,j)=>{m.x=10+j+i*4;m.y=10;m.onBattlefield=true})});
const g=new Game({units:[so,bs,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>q==='useOncePerBattle'?true:d();UA.install(g);
g.active=0;g.phase='movement';g.turn=1;const M0=so.models[0].prof.M,A0=so.models[0].weapons[0].A;
await g.trigger('unitSelectedToMove',so,'normal',0);const M1=so.models[0].prof.M;console.log('M',M0,M1,'A',A0,so.models[0].weapons[0].A);assert(M1>M0,'Move +2D6');
assert(bs.flags.ddQuake);const m=en.models[0];m.killedByAtk={attackerUnit:bs,wName:'Quake cannon'};assert.strictEqual(g.ddThr(m),3,'ddThr 3');m.killedByAtk={attackerUnit:bs,wName:'Lascannon'};assert.strictEqual(g.ddThr(m),6);
console.log('lote450 ok');})().catch(x=>{console.error(x);process.exit(1)});
