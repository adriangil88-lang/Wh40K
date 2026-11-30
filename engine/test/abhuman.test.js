const assert=require('assert'); const {Game}=require('../index'); const R=require('../roster'); const U=require('../unit');
(async()=>{
  const db=R.loadDB(); const c=R.makeUnit(db,'COMMISSAR',{owner:0,count:1}), b=R.makeUnit(db,'BULLGRYN SQUAD',{owner:0,count:3}), e=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1,count:5});
  for(const u of [c,b,e]) u.location='battlefield'; c.models[0].x=20;c.models[0].y=20; b.models.forEach((m,i)=>{m.x=23;m.y=19+i*1.5}); e.models.forEach((m,i)=>{m.x=45;m.y=10+i});
  const g=new Game({units:[c,b,e],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:5,stratagems:[]});
  g.players[0].detachment='Abhuman Auxiliaries'; const asked=[]; g.notify=async()=>{};
  g.askFn=async(k,p,pl,d)=>{ if(k==='issueOrder'){asked.push(pl.options.slice()); return 'Take Aim!';} return d(); };
  require('../detrules').install(g); require('../armyrules').install(g); await g.trigger('startOfBattle'); assert(U.unitKeywords(b).has('ABHUMAN'),'ABHUMAN');
  await g.trigger('startOfCommand',0); assert(asked.length&&asked[0].includes('Take Aim!'),'Take Aim! para Comisario'); assert(g.activeEffects.some(x=>/Take Aim/.test(x.stratagem||'')&&x.target===b),'orden a ABHUMAN');
  // Brood Brother
  const g2=new Game({units:[b,e],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:5,stratagems:[]}); g2.players[0].detachment='Brood Brother Auxilia'; g2.notify=async()=>{}; e.models.forEach((m,i)=>{m.x=30;m.y=19+i});
  g2.askFn=async(k,p,pl,d)=>k==='selectEnemyUnit'?e:d(); require('../detrules').install(g2); await g2.trigger('unitSelectedToShoot',b,0); assert.strictEqual(b.flags.shootOnly,e,'solo ese objetivo');
  await g2.trigger('endOfPhase','shooting',0); assert(!b.flags.shootOnly);
  console.log('abhuman OK');
})().catch(x=>{console.error(x);process.exit(1)});
