const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{
const dt=R.makeUnit(db,'RAVENWING DARK TALON',{owner:0}),en=R.makeUnit(db,'WRAITHBLADES',{owner:1}),px=R.makeUnit(db,'POXWALKERS',{owner:0}),bh=R.makeUnit(db,'RENEGADE OGRYN BEAST HANDLER',{owner:0});
[dt,en,px,bh].forEach((u,i)=>{u.location='battlefield';u.models.forEach((m,j)=>{m.x=10+j;m.y=5+i*6;m.onBattlefield=true;m.mods=m.mods||{}})});
const g=new Game({units:[dt,en,px,bh],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>d();UA.install(g);
g.active=1;g.turn=1;g.phase='fight';await g.trigger('endOfFight',1);assert.strictEqual(en.flags.slowedBy,0,'slowed');
g.active=1;g.phase='movement';g.dice.d6=()=>5;const M0=en.models[0].prof.M;await g.trigger('unitSelectedToMove',en,'normal',1);console.log('M',M0,en.models[0].prof.M);assert.strictEqual(en.models[0].prof.M,M0-3);
await g.trigger('endOfMovement');assert.strictEqual(en.flags.slowedBy,undefined,'expira');
console.log('beast rrCharge',bh.flags.rrCharge);
console.log('lote455 ok');})().catch(x=>{console.error(x);process.exit(1)});
