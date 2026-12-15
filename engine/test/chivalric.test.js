const assert=require('assert'); const {Game}=require('../index'); const R=require('../roster');
(async()=>{ const db=R.loadDB(); const mk=(n,o,c)=>R.makeUnit(db,n,{owner:o,count:c});
  const k=mk('KNIGHT PALADIN',0,1), a=mk('ARMIGER HELVERIN',0,1), e=mk('INTERCESSOR SQUAD',1,5), ch=mk('CAPTAIN',1,1);
  const g=new Game({units:[k,a,e,ch],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:5,stratagems:[]}); g.notify=async()=>{};
  g.askFn=async(kind,p,pl,d)=>{ if(kind==='chooseAbilityOption'){ return pl.options.find(o=>/tyrant|eager/.test(o))||pl.options[0]; } return d(); };
  g.units.forEach(x=>x.location='battlefield'); require('../detrules').install(g); require('../armyrules').install(g);
  await g.trigger('startOfBattle'); const o=g.players[0].oaths; assert.strictEqual(o.length,1); assert.strictEqual(o[0].deed.id,'tyrant'); assert.strictEqual(o[0].quality.id,'eager');
  assert((g.activeEffects||[]).some(x=>/eager/.test(x.stratagem)&&x.target===k),'quality');
  // completar deed: destruir al CHARACTER
  assert(o[0].target,'objetivo'); o[0].target.destroyed=true; const cp=g.players[0].cp; await g.trigger('endOfTurn',0); assert(o[0].fulfilled&&g.players[0].honoured&&g.players[0].cp===cp+1,'honoured +1CP (v1.7: elegido, no aleatorio)');
  console.log('chivalric OK'); })().catch(x=>{console.error(x.message);process.exit(1)});
