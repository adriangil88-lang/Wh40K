const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),U=require('../unit');const db=R.loadDB();
(async()=>{const mk=(n,o=0)=>R.makeUnit(db,n,{owner:o});const bh=mk('BLUE HORRORS'),ph=mk('PINK HORRORS'),en=mk('BATTLE SISTERS SQUAD',1);
const g=new Game({units:[bh,ph,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});const msgs=[];g.notify=async m=>msgs.push(m);g.ask=async(k,p,pl,d)=>k==='explodingHorrors'?pl.max:d();UA.install(g);
const place=(u,x,y)=>{u.location='battlefield';u.models.forEach((m,i)=>{m.x=x+(i%5)*1.2;m.y=y+Math.floor(i/5)*1.2;m.onBattlefield=true;});};
place(bh,10,10);place(ph,30,30);place(en,10,13.2);
// Split: destruir un BLUE HORROR y forzar 6
g.dice.d6=()=>6;const n0=bh.models.length;const m=bh.models[0];m.wounds=0;m.destroyed=true;(g.destroyedNow ||= []).push({m,byAttack:true});await g.flushDestroyed();
assert.strictEqual(bh.models.length,n0,'no se añade antes de acabar el ataque');await g.trigger('unitAttacksDone',en);
assert.strictEqual(bh.models.length,n0+1);assert.strictEqual(bh.models[bh.models.length-1].label,'BRIMSTONE HORROR');assert(bh.models[bh.models.length-1].onBattlefield);
// fallo con 3
g.dice.d6=()=>3;const m2=bh.models[1];m2.wounds=0;m2.destroyed=true;g.destroyedNow.push({m:m2,byAttack:true});await g.flushDestroyed();await g.trigger('unitAttacksDone',en);assert.strictEqual(bh.models.length,n0+1);
// Pink: dos Blue
g.dice.d6=()=>5;const p0=ph.models.length;const pm=ph.models[0];pm.wounds=0;pm.destroyed=true;g.destroyedNow.push({m:pm,byAttack:true});await g.flushDestroyed();await g.trigger('unitAttacksDone',en);
assert.strictEqual(ph.models.length,p0+2);assert.strictEqual(ph.models.filter(x=>x.label==='BLUE HORROR').length,2);
// Exploding
g.engagedWith=u=>u===bh?[en]:[];const w0=U.alive(en).reduce((s,x)=>s+x.wounds,0);g.dice.d6=()=>4;const b0=U.alive(bh).length;
await g.trigger('unitSelectedToFight',bh,0);assert(U.alive(bh).length<b0,'brimstone destruido');assert(U.alive(en).reduce((s,x)=>s+x.wounds,0)<w0||U.alive(en).length<en.models.length,'heridas mortales');
console.log('lote243 ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
