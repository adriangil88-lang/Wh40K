const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{const r=R.makeUnit(db,'RANGERS',{owner:0}),z=R.makeUnit(db,'ZEPHYRIM SQUAD',{owner:0}),sp=R.makeUnit(db,'SHINING SPEARS',{owner:0}),e=R.makeUnit(db,'TERMAGANTS',{owner:1});
const g=new Game({units:[r,z,sp,e],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();UA.install(g);
assert(sp.flags.ignoreVert,'Extreme Mobility');
// Path Of The Outcast: reacción al movimiento enemigo
for(const u of [r,e,z])u.location='battlefield';
let calls=[];g.runMove=async(u,p,t,spec)=>{calls.push([u.name,t,spec.maxFor()]);return true;};g.engagedWith=()=>[];g.unitDist=()=>5;
g.phase='movement';g.active=1;await g.trigger('unitMoved',e,'normal');
assert.strictEqual(calls.length,1,'Rangers reaccionan');assert(calls[0][2]>=1&&calls[0][2]<=6,'D6');
calls=[];g.active=0;await g.trigger('unitMoved',e,'normal');assert.strictEqual(calls.length,0,'solo en la fase del rival');
calls=[];g.active=1;g.unitDist=()=>9;await g.trigger('unitMoved',e,'normal');assert.strictEqual(calls.length,0,'fuera de 8"');
// Embodied Prophecy
g.unitDist=()=>5;g.ask=async(k,p,pl,d)=>k==='chooseAbilityOption'?'LETHAL HITS':d();
await g.trigger('unitSelectedToFight',z,0);
const eff=(g.activeEffects||[]).find(x=>x.stratagem==='Embodied Prophecy');assert(eff&&eff.ops.length===1&&eff.ops[0].abil==='LETHAL HITS','elige una');
await g.trigger('endOfFight',0);assert(!(g.activeEffects||[]).includes(eff),'se retira');
console.log('lote218 ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
