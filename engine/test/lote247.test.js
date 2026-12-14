const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),U=require('../unit');const db=R.loadDB();
(async()=>{const mk=(n,o=0)=>R.makeUnit(db,n,{owner:o});
const names={kf:'KAIROS FATEWEAVER',kd:'KNIGHT DESECRATOR',ld:'LORD DISCORDANT ON HELSTALKER',mp:'MASTER OF POSSESSION',nc:'NEMESIS CLAW',rr:'RED CORSAIRS REAVE-CAPTAIN',vc:'VENOMCRAWLER',ss:'SORCERER ON STEED OF SLAANESH',rp:'ROGUE PSYKER',ob:'RENEGADE OGRYN BRUTES'};const Us={};for(const k in names)Us[k]=mk(names[k]);
const en=mk('LAND RAIDER',1),en2=mk('BATTLE SISTERS SQUAD',1);
Us.kf.sheet.rules.abilities.push({name:'One Head Looks Forward',text:"At the end of your Command phase, if this model is on the battlefield, take a Leadership test for this model; if that test is passed, you gain 1CP."});   // v1.7 la sustituyó por Tactical Leader: se inyecta para seguir probando la mecánica
const g=new Game({units:[...Object.values(Us),en,en2],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});const msgs=[];g.notify=async m=>msgs.push(m);g.ask=async(k,p,pl,d)=>k==='useUnitAbility'?true:d();UA.install(g);
const place=(u,x,y)=>{u.location='battlefield';u.models.forEach((m,i)=>{m.x=x+(i%5)*1.5;m.y=y+Math.floor(i/5)*1.5;m.onBattlefield=true;});};
let c=0;for(const k in Us){place(Us[k],3+(c%5)*10,3+Math.floor(c/5)*10);c++;}place(en,40,35);place(en2,50,20);
const E=g.activeEffects;
assert(E.some(e=>e.target===Us.kd&&e.ops.some(o=>o.k==='atk.ignoreMods'&&o.cond)),'obsessive');
assert(E.some(e=>e.target===Us.nc&&e.ops.some(o=>o.stat==='to hit')),'visions');
assert.strictEqual(Us.ob.flags.lingerOnDeath,4);
// One Head
g.active=0;g.dice.twoD6=()=>12;const cp0=g.players[0].cp;await g.trigger('endOfCommand',0);assert.strictEqual(g.players[0].cp,cp0+1,'+1 PC');
// Sacrificial dagger
g.phase='shooting';const w0=U.alive(Us.mp).reduce((a,m)=>a+m.wounds,0);await g.trigger('unitSelectedToShoot',Us.mp,0);assert(g.activeEffects.some(e=>e.target===Us.mp&&e.duration==='phase'&&e.ops.some(o=>o.stat==='to wound')),'dagger');
assert(U.alive(Us.mp).reduce((a,m)=>a+m.wounds,0)<w0||msgs.some(m=>/herida mortal/.test(m)),'1 mw');
// Spirit thief
g.active=0;await g.trigger('startOfShooting',0);
// Psychic barrier
g.active=1;g.dice.d6=()=>4;await g.trigger('startOfShooting',1);assert(g.activeEffects.some(e=>e.target===Us.rp&&e.ops.some(o=>o.k==='unit.inv')),'barrier');
// Brutal raider
g.phase='charge';g.active=0;await g.trigger('chargeMoveEnded',Us.rr,0);assert(g.activeEffects.some(e=>e.target===Us.rr&&e.ops.some(o=>o.stat==='s')),'brutal');
console.log('lote247 ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
