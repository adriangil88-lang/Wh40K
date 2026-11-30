const assert=require('assert'); const {Game}=require('../index'); const R=require('../roster'); const UA=require('../unitabil'); const U=require('../unit');
(async()=>{ const db=R.loadDB(); const names=['Stand Vigil','Psychic Guidance','Hunting Hounds'];
  for(const n of names){ const ds=db.filter(x=>(x.rules.abilities||[]).some(a=>a.name===n)&&x.profiles); let ok=0;
    for(const d of ds){ const a=R.makeUnit(db,d.name,{owner:0}); const g=new Game({units:[a],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:2,stratagems:[]}); g.notify=async()=>{}; UA.install(g); if(g.unitAbilReport.installed.some(x=>x[1].startsWith(n)))ok++; }
    console.log(n,ok+'/'+ds.length); assert(ok>0,n+' debe instalarse en alguna unidad'); }
  // Psychic Guidance con psíquico cerca / lejos
  const d=db.find(x=>(x.rules.abilities||[]).some(a=>a.name==='Psychic Guidance'&&/within 12"/.test(a.text)&&/this unit/.test(a.text))&&x.profiles);
  const a=R.makeUnit(db,d.name,{owner:0}); let p=null; for(const x of db){ if(!/psyker/i.test((x.keywords||[]).join(' ')))continue; const t=R.makeUnit(db,x.name,{owner:0}); const k=U.unitKeywords(t); if(k.has('AELDARI')&&k.has('PSYKER')){p=t;break;} } assert(p,'psíquico Aeldari');
  const g=new Game({units:[a,p],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:2,stratagems:[]}); g.notify=async()=>{}; g.units.forEach(x=>x.location='battlefield');
  U.alive(a).forEach(m=>{m.x=10;m.y=10;m.onBattlefield=true}); U.alive(p).forEach(m=>{m.x=15;m.y=10;m.onBattlefield=true}); UA.install(g); const ld0=U.alive(a)[0].prof.Ld; await g.trigger('startOfBattle');
  console.log(d.name,'Ld cerca',U.alive(a)[0].prof.Ld,'(base',ld0+')'); assert.strictEqual(U.alive(a)[0].prof.Ld,6,'Ld 6+ con psíquico cerca');
  U.alive(p).forEach(m=>{m.x=50;m.y=40}); await g.trigger('endOfPhase'); assert.strictEqual(U.alive(a)[0].prof.Ld,ld0,'Ld base lejos');
  console.log('lote90 OK'); })().catch(x=>{console.error(x.stack||x.message);process.exit(1)});
