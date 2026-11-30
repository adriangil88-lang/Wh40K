const assert=require('assert'); const {Game}=require('../index'); const R=require('../roster'); const U=require('../unit'); const EF=require('../effects');
const mk=(det,units)=>{ const g=new Game({units,scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:5,stratagems:[]}); g.players[0].detachment=det; g.notify=async()=>{}; g.askFn=async(k,p,pl,d)=>d(); units.forEach(u=>u.location='battlefield'); require('../detrules').install(g); return g; };
(async()=>{
  const db=R.loadDB(); const e=()=>R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1,count:5});
  const b=R.makeUnit(db,'BREAKA BOYZ',{owner:0,count:5}); const g=mk('Wreckas',[b,e()]); await g.trigger('startOfBattle'); assert(g.activeEffects.some(x=>x.stratagem==='Wreckin’ and Lootin’'&&x.target===b),'Wreckas');
  const t=R.makeUnit(db,'GARGOYLES',{owner:0,count:5}); const g2=mk('Vanguard Onslaught',[t,e()]); await g2.trigger('startOfBattle');
  g2.tf(t).advanced=true; assert(EF.eligible(t,'declare a charge','advanced'),'carga tras avanzar'); g2.tf(t).fellBack=true; 
  console.log('wreckvan OK');
})().catch(x=>{console.error(x);process.exit(1)});
