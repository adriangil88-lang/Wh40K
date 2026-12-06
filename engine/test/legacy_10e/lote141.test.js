const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{
const bk=R.makeUnit(db,'BREAKA BOYZ',{owner:0}),wb=R.makeUnit(db,'WARBUGGIES',{owner:0}),ct=R.makeUnit(db,'CHAOS TERMINATORS',{owner:0}),bs=R.makeUnit(db,'BATTLE SISTERS SQUAD',{owner:0});
const foe=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});
const g=new Game({units:[bk,wb,ct,bs,foe],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};UA.install(g);
const inst=g.unitAbilReport.installed.map(x=>x[0]+'::'+x[1]);
for(const k of ['BREAKA BOYZ::Bomb Squigs','WARBUGGIES::Outflank','CHAOS TERMINATORS::Lethal Obsession','BATTLE SISTERS SQUAD::Cherub'])assert(inst.some(x=>x.startsWith(k)),k);
assert.strictEqual(wb.flags.outflank,true);
// Lethal Obsession: tras disparar se fijan rrCharge y chargeEngageOne
g.ask=async(k,p,pl,d)=>d();g.phase='shooting';g.lastShotTargets=new Set([foe]);
ct.location='battlefield';foe.location='battlefield';
await g.trigger('afterShooting',ct,'ranged');
assert.strictEqual(ct.flags.rrCharge,true);assert.deepStrictEqual(ct.flags.chargeEngageOne,[foe]);
// Cherub: Acto de Fe → +1 dado de milagro una sola vez
let gained=0;g.players[0].gainMiracle=async()=>{gained++;};
await g.trigger('actOfFaithPerformed',bs,'hit',0);await g.trigger('actOfFaithPerformed',bs,'hit',0);
assert.strictEqual(gained,1);
console.log('lote141 ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
