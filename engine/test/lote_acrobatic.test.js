// v1.7 Acrobatic Escape (Starweaver): +1 a las tiradas de peligro del desembarco de emergencia; Parting the Veil 1 CP
const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
const t=R.makeUnit(db,'STARWEAVER',{owner:0}),p=R.makeUnit(db,'GUARDIAN DEFENDERS',{owner:0}),e=R.makeUnit(db,'TRAITOR ENFORCER',{owner:1});
const g=new Game({units:[t,p,e],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3});g.notify=async()=>{};UA.install(g);
(async()=>{await g.trigger('startOfBattle');assert.strictEqual(t.flags.embHazardMod,1);
assert.strictEqual(require('../stratagems_11e.json').find(s=>/parting the veil/i.test(s.name)&&s.detachment==='Devoted of Ynnead').cp,1);
console.log('lote_acrobatic ok');})().catch(x=>{console.error(x);process.exit(1)});
