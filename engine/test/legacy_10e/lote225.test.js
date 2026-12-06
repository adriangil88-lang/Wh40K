const assert=require('assert');const A=require('../attack'),U=require('../unit'),{Dice}=require('../dice');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{const k=R.makeUnit(db,'KASTELAN ROBOTS',{owner:0}),en=R.makeUnit(db,'TERMAGANTS',{owner:1});
const g=new Game({units:[k,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(kk,p,pl,d)=>d();UA.install(g);
assert(k.flags.repulsorGrid,'Repulsor Grid instalada');
for(const u of g.units)u.location='battlefield';
const run=async(force,melee)=>{en.flags._rgMW=0;const c={dice:new Dice(),ask:async(kk,p,pl,d)=>d(),notify:async()=>{},game:g};c.dice.force(...force);
 await A.resolveAttackDice(c,[{skill:3,S:4,AP:0,D:1,autoHit:true,attackerUnit:en,melee:!!melee}],k);return en.flags._rgMW;};
assert.strictEqual(await run([4,6,6]),1,'salvación 6 → 1 mortal pendiente');
assert.strictEqual(await run([4,6,5]),0,'salvación 5 → nada');
assert.strictEqual(await run([4,6,6],true),0,'melé no cuenta');
// tras disparar: mortales al atacante
en.flags._rgMW=2;const before=U.alive(en).reduce((s,m)=>s+m.wounds,0);await g.trigger('afterShooting',en);
assert(U.alive(en).reduce((s,m)=>s+m.wounds,0)<before||U.alive(en).length<en.models.length,'mortales aplicadas');assert.strictEqual(en.flags._rgMW,0);
console.log('lote225 ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
