// v1.7: Runes of Fortune (Warlock): -1 (antes -2) a la tirada de carga
const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
assert(/subtract 1 from the Charge roll/.test(db.find(u=>u.name==='WARLOCK').rules.abilities.find(a=>a.name==='Runes of Fortune').text));
const w=R.makeUnit(db,'WARLOCK',{owner:0}),e=R.makeUnit(db,'TRAITOR ENFORCER',{owner:1});
const g=new Game({units:[w,e],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3});g.notify=async()=>{};UA.install(g);
(async()=>{await g.trigger('startOfBattle');assert.strictEqual(w.flags.chargePenalty,1);console.log('lote_runes_fortune ok');})();
