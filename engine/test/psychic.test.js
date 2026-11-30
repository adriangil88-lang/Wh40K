const assert=require('assert'); const {Game}=require('../index'); const R=require('../roster'); const U=require('../unit');
(async()=>{ const db=R.loadDB(); const mk=(n,o,c)=>R.makeUnit(db,n,{owner:o,count:c});
  const a=mk('CHIEF LIBRARIAN TIGURIUS',0,1), b=mk('INTERCESSOR SQUAD',1,5);
  const g=new Game({units:[a,b],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:5,stratagems:[]});
  const msgs=[]; g.notify=async(t)=>{msgs.push(t)}; g.units.forEach(x=>x.location='battlefield'); let yes=true; g.askFn=async(k,p,pl,x)=>k==='usePsychic'?yes:x();
  U.alive(a).forEach(m=>{m.x=10;m.y=10;}); U.alive(b).forEach(m=>{m.x=20;m.y=10;});
  require('../psychic').install(g);
  assert(g.psychicReport.psykers.some(x=>/TIGURIUS/i.test(x[0])&&x[1]===3),'psyker level 3: '+JSON.stringify(g.psychicReport));
  g.round=1; const sv=U.alive(a)[0].prof.Sv; await g.trigger('startOfMovement',0); // Prescience (nivel 2)
  assert(msgs.some(t=>/Prescience/.test(t)),'Prescience usada');
  await g.trigger('startOfShooting',0); // Telepathic Assault (nivel 1) → total 3/3
  assert(msgs.some(t=>/Telepathic Assault/.test(t)),'Telepathic Assault usada');
  msgs.length=0; await g.trigger('startOfCommand',0); // sin presupuesto: nada
  assert(!msgs.some(t=>/tirada psíquica/.test(t)),'sin presupuesto no se usa más');
  g.round=2; U.alive(a)[0].unit.battleShocked=false; a.battleShocked=false; await g.trigger('startOfShooting',0); assert(msgs.some(t=>/tirada psíquica/.test(t)),'nueva ronda, nuevo presupuesto');
  console.log('psychic OK'); })().catch(x=>{console.error(x.message);process.exit(1)});
