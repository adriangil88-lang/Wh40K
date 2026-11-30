const assert=require('assert'); const {Game}=require('../index'); const R=require('../roster'); const U=require('../unit');
const mk=(det,units)=>{ const g=new Game({units,scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:5,stratagems:[]}); g.players[0].detachment=det; g.notify=async()=>{}; g.askFn=async(k,p,pl,d)=>d(); units.forEach(u=>u.location='battlefield'); require('../detrules').install(g); return g; };
(async()=>{
  const db=R.loadDB(); const e=()=>R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1,count:5});
  const b=R.makeUnit(db,'BROADSIDE BATTLESUITS',{owner:0,count:1}); let g=mk('Retaliation Cadre',[b,e()]); await g.trigger('startOfBattle'); assert(g.activeEffects.some(x=>x.stratagem==='Bonded Heroes'&&x.target===b),'Bonded Heroes');
  const t=R.makeUnit(db,'TOMB BLADES',{owner:0,count:3}); g=mk('Skyshroud Spearhead',[t,e()]); await g.trigger('startOfBattle'); assert(t.models.every(m=>m.mods.deepStrike),'Deep Strike');
  g.tf(t).movedKind='ingress'; await g.trigger('unitSetUp',t,0); assert(g.activeEffects.some(x=>x.stratagem==='Transdimensional Deployment'),'+1 impactar');
  const a=R.makeUnit(db,'ALLARUS CUSTODIANS',{owner:0,count:2}); g=mk('Tharanatoi Hammerblow',[a,e()]); g.tf(a).movedKind='ingress'; await g.trigger('unitSetUp',a,0); assert(a.flags.rrCharge,'repetir carga');
  const w=R.makeUnit(db,'WRAITHGUARD',{owner:0,count:3}), k=R.makeUnit(db,'WARLOCK CONCLAVE',{owner:0,count:2}), en=e(); g=mk('Spirit Conclave',[w,k,en]); await g.trigger('startOfBattle');
  k.lastAttackerUnit=en; en.flags=en.flags||{}; k.models[0].destroyed=true; await g.trigger('modelDestroyed',k.models[0]); assert.strictEqual(en.flags.vengefulDead,1,'token');
  console.log('lote33 OK');
})().catch(x=>{console.error(x);process.exit(1)});
