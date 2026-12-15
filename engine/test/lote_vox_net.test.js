// v1.7 Commissar Graves · Vox-net: sus Órdenes pueden emitirse a una unidad elegible a ≤12"
const assert=require('assert');const R=require('../roster'),{Game}=require('../index');const db=R.loadDB();
const mk=(o,n,x)=>{const u=R.makeUnit(db,n,{owner:o});u.location='battlefield';u.models.forEach((m,i)=>{m.x=x+i*0.3;m.y=20;m.onBattlefield=true;});return u;};
(async()=>{
 for (const [x,exp] of [[30,true],[36,false]]) {
  const c=mk(0,'COMMISSAR GRAVES',20),r=mk(0,'CADIAN SHOCK TROOPS',x),e=mk(1,'TRAITOR ENFORCER',55);
  const g=new Game({units:[c,r,e],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};
  g.ask=async(k,p,pl,d)=>k==='issueOrder'?'Fix Bayonets!':k==='selectOrderTarget'?(pl.options.find(o=>/CADIAN/.test(o.name))||pl.options[0]):d();
  require('../armyrules').install(g);
  const ok=await g.issueOrderNow(c,1);assert(ok);
  const got=(g.activeEffects||[]).some(f=>f.target===r&&/Order/.test(f.stratagem||''));
  assert.strictEqual(got,exp,'a '+(x-20)+'" la Orden '+(exp?'debe':'no debe')+' emitirse');
 }
 console.log('vox_net ok');
})().catch(e=>{console.error(e);process.exit(1)});
