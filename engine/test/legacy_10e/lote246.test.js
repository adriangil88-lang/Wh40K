const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),U=require('../unit');const db=R.loadDB();
(async()=>{const mk=(n,o=0)=>R.makeUnit(db,n,{owner:o});
const sc=mk('SCREAMERS'),hv=mk('HAVOCS'),sh=mk('SHALAXI HELBANE'),ro=mk('ROTIGUS'),hh=mk('ACCURSED CULTISTS'),wp=mk('HERETIC ASTARTES DAEMON PRINCE WITH WINGS'),en=mk('BATTLE SISTERS SQUAD',1),en2=mk('BATTLE SISTERS SQUAD',1);
const g=new Game({units:[sc,hv,sh,ro,hh,wp,en,en2],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});const msgs=[];g.notify=async m=>msgs.push(m);g.ask=async(k,p,pl,d)=>d();UA.install(g);
const place=(u,x,y)=>{u.location='battlefield';u.models.forEach((m,i)=>{m.x=x+(i%5)*1.2;m.y=y+Math.floor(i/5)*1.2;m.onBattlefield=true;});};
place(sc,5,5);place(hv,5,15);place(sh,5,25);place(ro,30,5);place(hh,30,15);place(wp,30,25);place(en,10,5);place(en2,30,8);
// Stabilisation Talons
assert(g.activeEffects.some(e=>e.target===hv&&e.ops.some(o=>o.k==='atk.ignoreMods')),'talons');
// Slashing Dive
g.phase='movement';g.active=0;sc.flags.movedOver=[en];g.dice.d6=()=>5;const w0=U.alive(en).reduce((a,m)=>a+m.wounds,0),n0=U.alive(en).length;await g.trigger('unitMoved',sc,'normal');assert(msgs.some(m=>/Slashing Dive.*heridas mortales/.test(m)),'dive');
// Flying Horror
wp.flags.movedOver=[en2];g.dice.twoD6=()=>2;await g.trigger('unitMoved',wp,'normal');assert.strictEqual(en2.battleShocked,true,'flying horror');
// Monarch: quarry
g.round=1;await g.trigger('startOfRound',1);assert(msgs.some(m=>/presa/.test(m)),'quarry elegida');
// Virulent Blessing
g.phase='fight';place(en2,30,10);await g.trigger('startOfFight');assert(g.activeEffects.some(e=>e.ops.some(o=>o.k==='def.atk'&&o.dmg===1)),'virulent');
// Howling Horde
g.phase='shooting';g.active=1;let surged=0;g.surgeMove=async()=>{surged++;};const m=hh.models[0];m.wounds=0;m.destroyed=true;g.destroyedNow.push({m,byAttack:true});await g.flushDestroyed();await g.trigger('afterShooting',en,'normal');assert.strictEqual(surged,1,'howling horde');
console.log('lote246 ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
