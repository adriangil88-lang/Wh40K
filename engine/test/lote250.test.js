const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),U=require('../unit'),E=require('../effects');const db=R.loadDB();
(async()=>{const mk=(n,o=0)=>R.makeUnit(db,n,{owner:o});
const wg=mk('WOLF GUARD BATTLE LEADER'),az=mk('AZRAEL'),ib=mk('INTERCESSOR SQUAD'),fv=mk('AVENGER STRIKE FIGHTER'),ig=mk('CADIAN SHOCK TROOPS'),fl=mk('CRUSADER SQUAD',1),en=mk('BATTLE SISTERS SQUAD',1),wd=mk('WULFEN DREADNOUGHT');
const g=new Game({units:[wg,az,ib,fv,ig,fl,en,wd],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});const msgs=[];g.notify=async m=>msgs.push(m);g.ask=async(k,p,pl,d)=>d();UA.install(g);
const place=(u,x,y)=>{u.location='battlefield';u.models.forEach((m,i)=>{m.x=x+(i%5)*1.2;m.y=y+Math.floor(i/5)*1.2;m.onBattlefield=true;});};
place(wg,5,5);place(az,30,5);place(ib,33,8);place(fv,5,25);place(ig,9,25);place(fl,40,30);place(en,5,12);place(wd,45,5);
// Heroic Last Stand
assert.strictEqual(wg.flags.lingerOnDeath,2);assert(typeof wg.flags.lingerModelFn==='function');
// Masterful Tactician (ejército solo ADEPTUS ASTARTES)
{const az2=mk('AZRAEL'),ib2=mk('INTERCESSOR SQUAD');const g2=new Game({units:[az2,ib2],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g2.notify=async()=>{};g2.ask=async(k,p,pl,d)=>d();require('../armyrules').install(g2);UA.install(g2);place(az2,30,5);place(ib2,33,8);
assert(g2.combatDoctrineOps,'DOC expuesto');g2.active=0;await g2.trigger('startOfMovement',0);assert(((az2.flags.doctrines||ib2.flags.doctrines)||[]).length===1,'doctrina activa: '+JSON.stringify(ib2.flags.doctrines));}
// Fiery Vengeance
let shot=null;const orig=E.runShootNow;E.runShootNow=async(gg,job)=>{shot=job;};
g.phase='shooting';g.active=1;ig.models.forEach(m=>{m.wounds=0;m.destroyed=true;m.killedByAtk={attackerUnit:fl};});fl.keywords=[...(fl.keywords||[]),'FLY'];g.destroyedNow=ig.models.map(m=>({m,byAttack:true}));await g.flushDestroyed();
await g.trigger('afterShooting',fl,'normal');E.runShootNow=orig;assert(shot&&shot.unit===fv&&shot.onlyTarget===fl,'Fiery Vengeance dispara a '+(shot&&shot.onlyTarget&&shot.onlyTarget.name));
// Bestial Rage
let surged=0;g.surgeMove=async()=>{surged++;};await g.trigger('unitSelectedToShoot',en,1);wd.models[0].wounds-=1;await g.trigger('afterShooting',en,'normal');assert.strictEqual(surged,1,'Bestial Rage');
console.log('lote250 ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
