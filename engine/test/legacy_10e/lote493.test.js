const assert=require('assert'),R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),E=require('../effects'),A0=require('../attack'),U0=require('../unit');const db=R.loadDB();
(async()=>{
const mk=(n,o,x,y=5,c)=>{const u=R.makeUnit(db,n,c?{owner:o,count:c}:{owner:o});u.location='battlefield';u.models.forEach((m,j)=>{m.x=x+j*1.2;m.y=y;m.onBattlefield=true;m.mods=m.mods||{}});return u;};
const mkg=us=>{const g=new Game({units:us,scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>(q==='useUnitAbility'||q==='useOncePerBattle')?true:d();return g;}
{ // Unyielding Ancient: 1ª destrucción sin Deadly Demise; vuelve con D6 heridas fuera de Engagement Range
 const vc=mk('VENERABLE CONTEMPTOR DREADNOUGHT',0,10),near=mk('INTERCESSOR SQUAD',0,12,5),en=mk('LEGIONARIES',1,40);const g=mkg([vc,near,en]);UA.install(g);
 g.dice.d6=()=>6;g.dice.expr=()=>3;const w0=near.models.map(m=>m.wounds);const m=vc.models[0];m.wounds=0;A0.destroyModel(g.ctx(),m,false);await g.flushDestroyed();
 assert.deepStrictEqual(near.models.map(x=>x.wounds),w0,'sin Deadly Demise la primera vez');
 const c2=mk('VENERABLE CONTEMPTOR DREADNOUGHT',0,30),n2=mk('INTERCESSOR SQUAD',0,32,5);const g2=mkg([c2,n2,en]);UA.install(g2);g2.dice.d6=()=>6;g2.dice.expr=()=>3;const m2=c2.models[0];c2.flags._x=1;g2.endPhaseGains=[];const d0=n2.models.map(x=>x.wounds);const dd=m2.mods.deadlyDemise??m2.deadlyDemise;assert(dd===null||dd===undefined,'Deadly Demise suspendido');
 assert((g.endPhaseGains||[]).some(e=>e.revive===m&&e.th===2&&e.wExpr==='D6'),'revive con 2+ y D6 heridas');}
{ // Systematic Vigour: solo modelos CRYPTOTHRALL y solo ataques cuerpo a cuerpo
 const ct=mk('CRYPTOTHRALLS',0,10,5,2),en=mk('LEGIONARIES',1,12);const g=mkg([ct,en]);UA.install(g);g.phase='fight';let rolls=[];g.dice.d6=()=>{rolls.push(1);return 6};
 const m=ct.models[0];m.wounds=0;m.destroyed=true;m.killedByAtk={melee:true};(g.destroyedNow=g.destroyedNow||[]).push({m,byAttack:true});await g.flushDestroyed();assert(m.lingering,'muerto en melé: permanece y puede luchar');
 const m2=ct.models[1];m2.wounds=0;m2.destroyed=true;m2.killedByAtk={melee:false};(g.destroyedNow=g.destroyedNow||[]).push({m:m2,byAttack:true});await g.flushDestroyed();assert(!m2.lingering,'un ataque a distancia no activa Systematic Vigour');
 const m3=mk('CRYPTOTHRALLS',0,20,5,2).models[0];assert(ct.flags.lingerModelFn(m)&&!ct.flags.lingerModelFn({keywords:[],label:'CHRONOMANCER',name:'x'}),'solo modelos CRYPTOTHRALL');}
{ // The Stars Are Right con Orikan adjunto de verdad: el modelo es Orikan, no el primer modelo de la unidad
 const ok=mk('ORIKAN THE DIVINER',0,10),im=mk('IMMORTALS',0,12),en=mk('LEGIONARIES',1,14);const g=mkg([ok,im,en]);g.attachUnits(im,ok);UA.install(g);g.phase='fight';g.active=0;await g.trigger('startOfFight');
 const ef=(g.activeEffects||[]).find(e=>/Stars Are Right/i.test(e.stratagem));assert(ef,'efecto activo');const ori=ok.models[0]||im.models.find(m=>/orikan/i.test(String(m.compName||m.label||m.name)));
 const cond=ef.ops.find(o=>o.k==='atk.crit').cond.fn;assert(cond(g,im,ori),'crítico solo para Orikan');assert(!cond(g,im,im.models.find(m=>m!==ori)),'no para otros modelos');
 assert.strictEqual(ef.ops.find(o=>o.k==='wep.A').n,4,'Ataques triplicados (2→6)');assert.strictEqual(ef.ops.find(o=>o.k==='atk.mod').n,8,'Fuerza triplicada (4→12)');}
{ // Unyielding In The Face Of The Foe: +1 a la tirada de salvación (no a la característica) controlando un objetivo
 const hi=mk('HEAVY INTERCESSOR SQUAD',0,10),en=mk('LEGIONARIES',1,40);const g=new Game({units:[hi,en],scenario:{areas:[],objectives:[{id:'o1',x:10,y:5,r:1.6}],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};UA.install(g);
 const sv0=hi.models[0].prof.Sv;g.scenario.objectives[0].controller=0;await g.trigger('startOfBattle');assert.strictEqual(hi.flags.svBonus,1,'+1 a la tirada');assert.strictEqual(hi.models[0].prof.Sv,sv0,'la característica Sv no cambia');
 g.scenario.objectives[0].controller=1;await g.trigger('endOfPhase');assert.strictEqual(hi.flags.svBonus,0,'sin control no hay bono');}
console.log('lote493 ok');})().catch(e=>{console.error(e);process.exit(1)});
