// v1.7 Commissar Graves: Rush Them! (+1 avance/carga a un REGIMENT visible a 9") y Mechanised Spearhead a 12"
const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
const c=R.makeUnit(db,'COMMISSAR GRAVES ON FOOT',{owner:0}),r=R.makeUnit(db,'CADIAN SHOCK TROOPS',{owner:0}),e=R.makeUnit(db,'TRAITOR ENFORCER',{owner:1});
assert(U=>true);
const g=new Game({units:[c,r,e],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3});g.notify=async()=>{};UA.install(g);
c.models.forEach(m=>{m.x=20;m.y=20;});r.models.forEach((m,i)=>{m.x=26+i*0.3;m.y=20;});e.models.forEach(m=>{m.x=50;m.y=20;});
(async()=>{await g.trigger('startOfBattle');g.active=0;g.phase='movement';await g.trigger('startOfMovement',0);
assert.strictEqual(r.flags.advBonus,1);assert.strictEqual(r.flags.chargeMod,1);
await g.trigger('endOfTurn',0);assert(!r.flags.advBonus&&!r.flags.chargeMod,'expira al final del turno');
const gr=db.find(u=>u.name==='COMMISSAR GRAVES');assert(/within 12"/.test(gr.rules.abilities.find(a=>a.name==='Mechanised Spearhead').text));
console.log('lote_rush_them ok');})().catch(x=>{console.error(x);process.exit(1)});
