const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),U=require('../unit');const db=R.loadDB();
(async()=>{const cx=R.makeUnit(db,'CULEXUS ASSASSIN',{owner:0}),ca=R.makeUnit(db,'CALLIDUS ASSASSIN',{owner:0}),en=R.makeUnit(db,'BATTLE SISTERS SQUAD',{owner:1});
const g=new Game({units:[cx,ca,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>(k==='useUnitAbility'?true:d());UA.install(g);
const ins=JSON.stringify(g.unitAbilReport.installed);for(const n of ['Etheric Emergence','Acrobatic Escape'])assert(ins.includes(n),'falta '+n);
// Etheric Emergence
cx.location='reserves';cx.models.forEach(m=>{m.keywords=(m.keywords||[]).concat('DEEP STRIKE');});g.phase='movement';const opts={};
await g.trigger('beforeIngress',cx,0,opts);assert.strictEqual(opts.awayDist,6);assert.strictEqual(g.tf(cx).noCharge,true);
// Acrobatic Escape: fin de turno rival con >3" → reservas
ca.location='battlefield';ca.models.forEach(m=>{m.x=10;m.y=10;m.onBattlefield=true;});en.location='battlefield';en.models.forEach(m=>{m.x=40;m.y=10;m.onBattlefield=true;});
await g.trigger('endOfTurn',0);assert.strictEqual(ca.location,'battlefield','no en su propio turno');
await g.trigger('endOfTurn',1);assert.strictEqual(ca.location,'reserves');assert.strictEqual(ca.flags.ingressRound1,true);
console.log('lote235 ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
