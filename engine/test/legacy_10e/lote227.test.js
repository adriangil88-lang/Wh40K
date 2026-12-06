const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),U=require('../unit');const db=R.loadDB();
(async()=>{const o=R.makeUnit(db,'ORION ASSAULT DROPSHIP',{owner:0}),c=R.makeUnit(db,'CUSTODIAN GUARD',{owner:0}),sb=R.makeUnit(db,'SERVITOR BATTLECLADE',{owner:0});
const g=new Game({units:[o,c,sb],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();UA.install(g);
const ins=JSON.stringify(g.unitAbilReport.installed);for(const n of ['Assault Dropship','Network Override'])assert(ins.includes(n),'falta '+n);
// Assault Dropship
g.phase='movement';g.active=0;g.tf(c).disembarked='tactical';g.tf(c).disembarkedFrom=o;g.tf(c).advanced=true;
const EF=require('../effects');assert(!EF.eligible(c,'declare a charge','advanced'),'sin habilidad no puede cargar tras avanzar');
await g.trigger('unitSelectedToMove',c,'advance',0);
assert(EF.eligible(c,'declare a charge','advanced'),'tras desembarco táctico puede cargar tras avanzar');
await g.trigger('endOfTurn',0);assert(!EF.eligible(c,'declare a charge','advanced'),'se retira al final del turno');
// no aplica si desembarcó de otro modo
g.tf(c).disembarked='rapid';await g.trigger('unitSelectedToMove',c,'advance',0);assert(!EF.eligible(c,'declare a charge','advanced'),'solo desembarco táctico');
// Network Override
assert.strictEqual(sb.flags.actionAfterAdvance,true);assert.strictEqual(sb.flags.shootAfterAction,true);
sb.models[0].destroyed=true;assert.strictEqual(sb.flags.actionAfterAdvance,false,'sin Underseer no');
console.log('lote227 ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
