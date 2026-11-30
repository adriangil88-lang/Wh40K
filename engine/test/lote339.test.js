const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),U=require('../unit');const db=R.loadDB();
(async()=>{const u=R.makeUnit(db,'TACTICAL SQUAD',{owner:0,size:10});u.location='setup';const g=new Game({units:[u],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};UA.install(g);
assert(JSON.stringify(g.unitAbilReport.installed).includes('Combat Squads'));
if(U.alive(u).length===10){g.ask=async()=>true;const n0=g.units.length;await g.combatSquadsSplit();assert.strictEqual(g.units.length,n0+1);assert.strictEqual(U.alive(u).length,5);}
console.log('lote339 ok');})();