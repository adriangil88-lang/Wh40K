const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),U=require('../unit'),E=require('../effects');const db=R.loadDB();
(async()=>{
const mo=R.makeUnit(db,'MORTARION',{owner:0}),dg=R.makeUnit(db,'PLAGUE MARINES',{owner:0}),en=R.makeUnit(db,'WRAITHBLADES',{owner:1}),dp=R.makeUnit(db,'DAEMON PRINCE OF SLAANESH',{owner:0});
[mo,dg,en,dp].forEach((u,i)=>{u.location='battlefield';u.models.forEach((m,j)=>{m.x=10+j*0.5+(i==1?3:0)+(i==2?10:0)+(i==3?30:0);m.y=10;m.onBattlefield=true;m.mods=m.mods||{}})});
const g=new Game({units:[mo,dg,en,dp],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>d();UA.install(g);
assert(dp.flags.fightOnDeath===2&&dp.flags.fodMelee,'Ecstatic Death: 2+ cuerpo a cuerpo');
g.active=1;g.turn=1;g.phase='fight';await g.trigger('targetsSelected',en,[dg],{kind:'fight'},[]);
assert(dg.flags.fightOnDeath===2&&dg.flags.fodMelee,'Boon Of Death aplica fightOnDeath 2+ a la unidad objetivo');
// una sola vez por turno
const dg2=dg;dg.flags.fightOnDeath=undefined;await g.trigger('targetsSelected',en,[dg],{kind:'fight'},[]);assert(dg.flags.fightOnDeath===undefined,'no se repite el mismo turno');
g.turn=2;g.phase='shooting';let shot=null;const orig=E.runShootNow;E.runShootNow=async(gg,job)=>{shot=job;};
await g.trigger('targetsSelected',en,[dg],{kind:'normal'},[]);await g.trigger('afterShooting',en);
E.runShootNow=orig;assert(shot&&shot.unit===dg&&shot.onlyTarget===en,'Inflamed Reprisal dispara de vuelta solo al atacante');

{const bl=R.makeUnit(db,'BE LAKOR',{owner:0}),fr=R.makeUnit(db,'BLOODLETTERS',{owner:0}),e2=R.makeUnit(db,'WRAITHGUARD',{owner:1});
[bl,fr,e2].forEach((u,i)=>{u.location='battlefield';u.models.forEach((m,j)=>{m.x=10+j*0.5+(i==1?3:0)+(i==2?7:0);m.y=40;m.onBattlefield=true;m.mods=m.mods||{}})});
const g3=new Game({units:[bl,fr,e2],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g3.notify=async()=>{};let pk='Wreathed In Shadows';g3.ask=async(q,p,o,d)=>q==='chooseAbilityOption'?pk:d();UA.install(g3);
await g3.trigger('startOfRound');const has=n=>(g3.activeEffects||[]).some(e=>e.stratagem===n&&e.target===fr&&!e.ended);
assert(has('Wreathed In Shadows'),'Wreathed In Shadows: limite de 18" a LEGIONES DAEMONICA');
pk='Pall Of Despair';await g3.trigger('startOfRound');assert(!has('Wreathed In Shadows'));
e2.models[0].destroyed=true;e2.models[0].wounds=0;assert(g3.bsExtraFns.some(f=>f(1).includes(e2)),'Pall Of Despair fuerza test a enemigo bajo Starting Strength a 9"');
bl.models[0].wounds-=5;const w0=bl.models[0].wounds;await g3.trigger('battleShockFailed',e2);assert(bl.models[0].wounds>w0,'Be lakor recupera heridas');
pk='Shadow Lord';await g3.trigger('startOfRound');assert(has('Shadow Lord'),'Shadow Lord da re-roll de 1');}

{const dp2=R.makeUnit(db,'HERETIC ASTARTES DAEMON PRINCE',{owner:0}),pm=R.makeUnit(db,'LEGIONARIES',{owner:0});
[dp2,pm].forEach((u,i)=>{u.location='battlefield';u.models.forEach((m,j)=>{m.x=10+j*0.5+(i?2:0);m.y=5;m.onBattlefield=true;m.mods=m.mods||{}})});
const g4=new Game({units:[dp2,pm],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g4.notify=async()=>{};g4.ask=async(q,p,o,d)=>d();UA.install(g4);
await g4.trigger('startOfCommand',0);
assert(dp2.keywords.includes('LONE OPERATIVE'),'Lord Of Chaos: Lone Operative a 3" de infanteria HA');
assert(pm.flags.benefitCover||(g4.activeEffects||[]).some(e=>e.stratagem==='Dark Blessing (Aura)'&&e.target===pm&&!e.ended),'Dark Blessing da Benefit of Cover');
pm.models.forEach(m=>{m.x+=20});await g4.trigger('unitMoved',pm,'normal');assert(!dp2.keywords.includes('LONE OPERATIVE'),'Lone Operative retirado al alejarse');}
console.log('lote479 ok');})().catch(x=>{console.error(x);process.exit(1)});
