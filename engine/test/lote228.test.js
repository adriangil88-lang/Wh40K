const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),U=require('../unit');const db=R.loadDB();
(async()=>{const cr=R.makeUnit(db,'CANIS REX',{owner:0}),hk=R.makeUnit(db,'SIR HEKHTUR',{owner:0});
const g=new Game({units:[cr,hk],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();UA.install(g);
assert(JSON.stringify(g.unitAbilReport.installed).includes('Using Sir Hekhtur'));
await g.trigger('startOfBattle');assert.strictEqual(hk.embarkedIn,cr);assert.strictEqual(hk.location,'embarked');assert(cr.embarked.includes(hk));
console.log('lote228 ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
