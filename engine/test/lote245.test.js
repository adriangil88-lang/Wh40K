const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),U=require('../unit');const db=R.loadDB();
(async()=>{const mk=(n,o=0)=>R.makeUnit(db,n,{owner:o});
const da=mk('DARK APOSTLE'),cl=mk('CHAOS LORD WITH JUMP PACK'),lh=mk('LORD DISCORDANT ON HELSTALKER'),ch=mk('THE CHANGELING'),en=mk('BATTLE SISTERS SQUAD',1),veh=mk('LAND RAIDER',1);
const g=new Game({units:[da,cl,lh,ch,en,veh],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});const msgs=[];g.notify=async m=>msgs.push(m);g.ask=async(k,p,pl,d)=>k==='useUnitAbility'?true:d();UA.install(g);
const place=(u,x,y)=>{u.location='battlefield';u.models.forEach((m,i)=>{m.x=x+(i%5)*1.2;m.y=y+Math.floor(i/5)*1.2;m.onBattlefield=true;});};
place(da,5,5);place(cl,5,15);place(lh,20,20);place(ch,40,30);place(en,5,7.2);place(veh,28,20);
assert(!cl.flags.pileDist,'Cruel Hunter sin lider: no aplica');
// Corrupt Machine Spirits
g.active=0;g.dice.d6=()=>6;g.dice.d3=()=>2;const w0=veh.models[0].wounds;await g.trigger('startOfShooting',0);assert(veh.models[0].wounds<w0||veh.destroyed||msgs.some(m=>/heridas mortales/.test(m)),'CMS');
// Mischief and confusion
place(en,36,30);g.active=1;g.dice.d6=()=>6;await g.trigger('startOfShooting',1);assert.strictEqual(g.tf(en).noShoot,true,'no elegible');
g.active=1;en.turn=null;place(en,36,30);g.dice.d6=()=>3;await g.trigger('startOfShooting',1);assert(g.activeEffects.some(e=>e.target===en&&e.ops.some(o=>o.n===-1&&o.stat==='to hit')),'-1 hit');
// Malign Sacrifice (Dark Disciple presente?)
const dd=da.models.filter(m=>/dark disciple/i.test(String(m.label)));console.log('disciples',dd.length,'labels',[...new Set(da.models.map(m=>m.label))]);
if(dd.length){place(en,5,7.2);g.engagedWith=u=>u===da?[en]:[];g.dice.d6=()=>6;const e0=U.alive(en).length;await g.trigger('startOfFight');assert(dd[0].destroyed,'disciple sacrificado');}
console.log('lote245 ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
