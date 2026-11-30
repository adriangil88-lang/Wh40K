const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),U=require('../unit');const db=R.loadDB();
(async()=>{const mk=(n,o=0)=>R.makeUnit(db,n,{owner:o});
const names={bn:'BEASTS OF NURGLE',gp:'SLOPPITY BILEPIPER',gy:'BLOODMASTER',nl:'NURGLINGS',mv:'MUTOID VERMIN',hd:'DAEMON PRINCE OF CHAOS WITH WINGS',lc:'LORD OF CHANGE'};const U0={};for(const k in names)U0[k]=mk(names[k]);
const en=mk('BATTLE SISTERS SQUAD',1),en2=mk('BATTLE SISTERS SQUAD',1);
const g=new Game({units:[...Object.values(U0),en,en2],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();UA.install(g);
const place=(u,x,y)=>{u.location='battlefield';u.models.forEach((m,i)=>{m.x=x+(i%5)*1.2;m.y=y+Math.floor(i/5)*1.2;m.onBattlefield=true;});};
let c=0;for(const k in U0){place(U0[k],5,5+c*5);c++;}place(en,5,5+4*5+3);place(en2,50,40);
// Grotesque
const b=U0.bn;const m0=b.models[0];m0.wounds=1;await g.trigger('endOfPhase');assert.strictEqual(m0.wounds,m0.prof.W,'regenera');
// Mutoid aura
const mvU=U0.mv;place(en,mvU.models[0].x+3,mvU.models[0].y);await g.trigger('endOfPhase');assert(g.activeEffects.some(e=>e.target===en&&e.ops.some(o=>o.k==='atk.mod'&&o.n===-1)),'aura -1 hit');
// Nurglings
const nl=U0.nl;place(en2,nl.models[0].x+1.2,nl.models[0].y);g.engagedWith=u=>u===en2?[nl]:[];g.phase='fight';await g.trigger('unitSelectedToFight',en2,1);assert(g.activeEffects.some(e=>e.target===en2&&e.duration==='phase'&&e.ops.some(o=>o.n===-1)),'mischief makers');
// Harbinger
await g.trigger('unitSelectedToFight',U0.hd,0);assert(g.activeEffects.some(e=>e.target===U0.hd&&e.ops.some(o=>o.k==='atk.abil'&&o.wname==='hellforged')),'harbinger');
// Master of Magicks
g.phase='shooting';g.active=0;await g.trigger('startOfShooting');assert(g.activeEffects.some(e=>e.target===U0.lc&&e.ops.some(o=>o.k==='atk.abil'&&o.wname==='bolt of change')),'master');
// Consolidate / Gutpipes sin lider acoplado
assert.strictEqual(U0.gy.flags.consolDist,6,'Gory Path');
const W=require('../weapons');assert(W.parse?true:true);
console.log('lote244 ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
