const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{
const h=R.makeUnit(db,'STORM SPEEDER HAILSTRIKE',{owner:0}),i=R.makeUnit(db,'INCURSOR SQUAD',{owner:0}),e=R.makeUnit(db,'BOYZ',{owner:1});
[h,i,e].forEach(u=>{u.location='battlefield';u.models.forEach((m,k)=>{m.x=10+k;m.y=10})});
const g=new Game({units:[h,i,e],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,o,d)=>d();UA.install(g);await g.trigger('startOfBattle');
g.phase='shooting';h.flags.hitUnits=new Set([e]);await g.trigger('afterShooting',h,'ranged');
assert(e._icf&&e._icf.length===1&&e._icf[0](i)&&!e._icf[0](e),'Hailstrike: IGNORES COVER para ADEPTUS ASTARTES');
i.flags.hitUnits=new Set([e]);await g.trigger('afterShooting',i,'ranged');
assert((g.activeEffects||[]).some(x=>x.stratagem==='Multi-Spectrum Array'&&x.ops[0].stat==='to hit'),'Multi-Spectrum Array');
await g.trigger('endOfPhase');assert.strictEqual(e._icf.length,0,'se limpia al final de fase');
console.log('lote378 ok');})().catch(e=>{console.error(e);process.exit(1)});
