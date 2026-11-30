const assert=require('assert'); const {Game}=require('../index'); const R=require('../roster'); const U=require('../unit'); const EF=require('../effects'); const W=require('../weapons');
(async()=>{ const db=R.loadDB();
  const a=R.makeUnit(db,'BOYZ',{owner:0,count:10}), e=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1,count:5});
  const g=new Game({units:[a,e],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:2,stratagems:[]}); g.notify=async()=>{}; g.units.forEach(x=>x.location='battlefield');
  require('../armyrules').install(g); await g.trigger('startOfBattle');
  assert(a.flags.advReroll,'Waaagh!: re-roll de avance'); assert(!EF.eligible(a,'declare a charge','advanced'));
  const inv0=U.alive(a)[0].prof.InSv; g.turn=1; g.askFn=async(k,p,pl,x)=>k==='warCry'?true:x();
  await g.trigger('startOfCommand',0);
  assert(a.flags.riledUp,'riled up'); assert.strictEqual(U.alive(a)[0].prof.InSv,5,'5+ InSv'); assert(EF.eligible(a,'declare a charge','advanced'),'avance no impide carga');
  assert(EF.grantedAbilities(g,a,false,U.alive(a)[0]).length>0,'ASSAULT a ataques a distancia');
  // expiración al final del siguiente turno
  g.turn=(g.turn||1); EF.expire(g,'turn',0); assert(a.flags.riledUp,'no expira en el mismo turno'); g.turn+=1; EF.expire(g,'turn',0); assert(!a.flags.riledUp,'expira al final del siguiente turno'); assert.strictEqual(U.alive(a)[0].prof.InSv,inv0,'InSv restaurada'); assert(!EF.eligible(a,'declare a charge','advanced'),'elig retirada');
  console.log('inv antes',inv0,'riled',a.flags.riledUp,'inv ahora',U.alive(a)[0].prof.InSv);
  console.log('lote79b OK'); })().catch(x=>{console.error(x.stack||x.message);process.exit(1)});
