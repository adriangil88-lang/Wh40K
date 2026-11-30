const assert=require('assert'); const {Game}=require('../index'); const R=require('../roster'); const S=require('../strat'); const UA=require('../unitabil');
(async()=>{ const db=R.loadDB();
  const mk=(name,own)=>R.makeUnit(db,name,{owner:own});
  const find=n=>db.find(d=>(d.rules.abilities||[]).some(a=>a.name===n)&&d.profiles);
  // Necrodermis
  const nd=find('Necrodermis'); const c=mk(nd.name,0), e=mk('BOYZ',1);
  const g=new Game({units:[c,e],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:2,stratagems:[]}); g.notify=async()=>{}; g.units.forEach(x=>x.location='battlefield');
  UA.install(g); assert(g.unitAbilReport.installed.some(x=>x[1]==='Necrodermis'),'Necrodermis instalada');
  // Legendary Freeblade: una vez por turno
  const fb=find('Legendary Freeblade'), t=mk(fb.name,0);
  const g2=new Game({units:[t,mk('BOYZ',1)],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:2,stratagems:[]}); g2.notify=async()=>{}; g2.units.forEach(x=>x.location='battlefield'); g2.askFn=async(k,p,pl,x)=>k==='useCpReduce'?true:x();
  const def={name:'T',cp:2,apply:async()=>true};
  g2.turn=1; g2.players[0].cp=5; await S.use(g2,0,def,t,{},{}); assert.strictEqual(g2.players[0].cp,4,'freeblade -1');
  g2.stratUse=[]; g2.players[0].cp=5; await S.use(g2,0,def,t,{},{}); assert.strictEqual(g2.players[0].cp,3,'solo una vez por turno');
  g2.turn=2; g2.stratUse=[]; g2.players[0].cp=5; await S.use(g2,0,def,t,{},{}); assert.strictEqual(g2.players[0].cp,4,'nuevo turno');
  // Data-Tether
  const dt=find('Broad Spectrum Data-Tether'); const u=mk(dt.name,0);
  const g3=new Game({units:[u,mk('BOYZ',1)],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:2,stratagems:[]}); g3.notify=async()=>{}; g3.units.forEach(x=>x.location='battlefield'); g3.dice.d6=()=>5;
  g3.players[0].cp=5; await S.use(g3,0,{name:'X',cp:1,apply:async()=>true},u,{},{}); assert.strictEqual(g3.players[0].cp,5,'paga 1, gana 1');
  g3.dice.d6=()=>4; g3.stratUse=[]; g3.players[0].cp=5; await S.use(g3,0,{name:'X',cp:1,apply:async()=>true},u,{},{}); assert.strictEqual(g3.players[0].cp,4,'sin 5+ no gana');
  console.log('lote83 OK'); })().catch(x=>{console.error(x.stack||x.message);process.exit(1)});
