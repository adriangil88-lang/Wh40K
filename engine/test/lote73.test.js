const assert=require('assert'); const {Game}=require('../index'); const R=require('../roster'); const U=require('../unit');
(async()=>{ const db=R.loadDB(); const mk=(n,o,c)=>R.makeUnit(db,n,{owner:o,count:c});
  const a=mk('WAZBOM BLASTAJET',0,1), b=mk('INTERCESSOR SQUAD',1,5), c=mk('INTERCESSOR SQUAD',1,5);
  a.sheet.rules.abilities=(a.sheet.rules.abilities||[]).concat([{name:'Pulse Jet',text:'x'}]); a.keywords=(a.keywords||[]).filter(k=>k!=='AIRCRAFT'); a.sheet.keywords=(a.sheet.keywords||[]).filter(k=>!/aircraft/i.test(k));
  const g=new Game({units:[a,b,c],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});
  const msgs=[]; g.notify=async(t)=>{msgs.push(t)}; g.units.forEach(x=>x.location='battlefield');
  U.alive(a).forEach(m=>{m.x=5;m.y=20;}); U.alive(b).forEach((m,i)=>{m.x=15;m.y=18+i;});
  U.alive(c).forEach((m,i)=>{m.x=50;m.y=18+i;});
  assert(g.hasPulseJet(a),'tiene Pulse Jet'); assert(!g.hasPulseJet(b));
  assert(g.eligibleMoveTypes(a,0).includes('pulsejet'),'elegible si no enganchada');
  assert(!g.eligibleMoveTypes(b,1).includes('pulsejet'));
  g.round=1; g.turn=1; g.askFn=async(k,p,pl,x)=>{ if(k==='moveUnit'){ return {models:U.alive(a).map(m=>({id:m.id,path:[[m.x+22,m.y]],vert:40}))}; } return x(); };
  const ok=await g.pulseJetMove(a,0);
  assert(msgs.some(t=>/PULSE JET MOVE/.test(t)),'avisa de tirada de pulso');
  const roll=+msgs.find(t=>/PULSE JET MOVE/.test(t)).match(/pulso (\d)/)[1];
  console.log('roll',roll,'ok',ok,msgs.filter(t=>!/PULSE/.test(t)).slice(-2));
  if(roll>=4){ assert(ok,'mueve 22" ignorando vertical y atravesando modelos'); assert(g.tf(a).noCharge&&g.tf(a).noAction,'sin carga ni accion'); assert(g.activeEffects.some(e=>e.stratagem==='Pulse Jet Move'),'-1 impactar'); assert(!g.canStartAction(a,{name:'x'}),'no inicia accion'); }
  console.log('lote73 OK'); })().catch(x=>{console.error(x.stack||x.message);process.exit(1)});
