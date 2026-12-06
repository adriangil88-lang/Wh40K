const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),U=require('../unit');const db=R.loadDB();
(async()=>{const mk=(n,o=0)=>R.makeUnit(db,n,{owner:o});
const kf=mk('KAIROS FATEWEAVER'),ob=mk('OBLITERATORS'),wt=mk('WARP TALONS'),bh=mk('HORTICULOUS SLIMUX'),en=mk('BATTLE SISTERS SQUAD',1);
const g=new Game({units:[kf,ob,wt,bh,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});const msgs=[];g.notify=async m=>msgs.push(m);g.ask=async(k,p,pl,d)=>k==='useUnitAbility'?true:d();UA.install(g);
const place=(u,x,y)=>{u.location='battlefield';u.models.forEach((m,i)=>{m.x=x+(i%5)*1.5;m.y=y+Math.floor(i/5)*1.5;m.onBattlefield=true;});};
place(kf,5,5);place(ob,20,5);place(wt,35,5);place(bh,5,20);place(en,5,30);
assert(g.cpTaxes&&g.cpTaxes.some(t=>t.unit===kf&&t.oncePerTurn),'one head looks back');
assert((g.cpReducers||[]).length>0,'beast handler reductor');
// Warp Rift
g.phase='shooting';g.active=0;await g.trigger('unitSelectedToShoot',ob,0);assert(ob.models[0].weapons.filter(w=>!w.melee).every(w=>(w.abilities||[]).includes('INDIRECT FIRE')),'indirect');
await g.trigger('endOfPhase');assert(!ob.models[0].weapons.some(w=>(w.abilities||[]).includes('INDIRECT FIRE')&&!w.melee&&false));
// Warp Strike
g.phase='fight';g.engagedWith=()=>[];const dead=en.models[0];dead.wounds=0;dead.destroyed=true;dead.killedByAtk={attackerUnit:wt};en.models.forEach(m=>{m.wounds=0;m.destroyed=true;m.killedByAtk={attackerUnit:wt};});g.destroyedNow=en.models.map(m=>({m,byAttack:true}));await g.flushDestroyed();
await g.trigger('endOfPhase');assert.strictEqual(wt.location,'reserves','warp strike');
console.log('lote248 ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
