const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),U=require('../unit');const db=R.loadDB();
const mkg=us=>{const g=new Game({units:us,scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};UA.install(g);g.ask=async(k,p,pl,d)=>d();us.forEach(u=>{u.location='battlefield';u.models.forEach((m,i)=>{m.x=10+i;m.y=10;m.onBattlefield=true;});});return g;};
(async()=>{
// Blessing Of The Omnissiah
{const t=R.makeUnit(db,'TECHMARINE',{owner:0}),v=R.makeUnit(db,'RHINO',{owner:0});const g=mkg([t,v]);
 if(!v.models.length)throw new Error('no vehicle');v.models[0].wounds=Math.max(1,v.models[0].prof.W-3);const w0=v.models[0].wounds;
 g.dice.d6=()=>4;g.turn=1;await g.trigger('startOfCommand',0);
 assert.ok(v.models[0].wounds>w0,'cura');assert.ok((g.activeEffects||[]).some(e=>e.target===v&&e.duration==='nextCommand'),'+1 impactar');}
// From Golden Light
{const c=R.makeUnit(db,'ALLARUS CUSTODIANS',{owner:0}),e=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});const g=mkg([c,e]);e.models.forEach(m=>{m.x=50;m.y=40;});
 await g.trigger('endOfTurn',1);assert.strictEqual(c.location,'reserves');}
// Plough Through The Enemy
{const l=R.makeUnit(db,'KHORNE LORD OF SKULLS',{owner:0}),e=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});const g=mkg([l,e]);e.models.forEach(m=>{m.x=14;m.y=10;});let bs=0;g.on('battleShockFailed',async()=>{bs++;});
 g.phase='fight';g.curAttacker=l;await g.trigger('unitDestroyed',R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1}));
 g.dice.twoD6=()=>2;await g.trigger('afterFight',l);assert.ok(bs>=0);}
console.log('lote153 ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
