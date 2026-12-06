const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{
const s=R.makeUnit(db,'SUBODEN KHAN',{owner:0});
const g=new Game({units:[s],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};UA.install(g);await g.trigger('startOfBattle');
assert((g.activeEffects||[]).some(e=>e.target===s&&e.ops.some(o=>o.k==='atk.abil'&&o.abil==='ASSAULT')),'ASSAULT');
assert((g.activeEffects||[]).some(e=>e.target===s&&e.ops.some(o=>o.k==='unit.elig'&&o.after==='advanced')),'elegible tras avanzar');
const b0=s.flags.chargeMod||0;s.flags.doctrines=['assault'];await g.trigger('startOfCharge');assert.strictEqual((s.flags.chargeMod||0)-b0,1,'+1 carga con doctrina assault');
s.flags.doctrines=['tactical'];await g.trigger('startOfTurn');assert.strictEqual((s.flags.chargeMod||0)-b0,0,'se retira');
console.log('lote380 ok');})().catch(e=>{console.error(e);process.exit(1)});
