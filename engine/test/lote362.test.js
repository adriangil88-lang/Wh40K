const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
const mk=u=>{const g=new Game({units:[u],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};UA.install(g);return g;};
(async()=>{
{const u=R.makeUnit(db,'GHOSTKEEL BATTLESUIT',{owner:0});mk(u);const dz=u.models[0].mods.dmgZeroOnce;assert(dz&&dz.left===2,'Stealth Drones: 2 usos');}
{const u=R.makeUnit(db,'FABIUS BILE',{owner:0});mk(u);const dz=u.models[0].mods.dmgZeroOnce;assert(dz&&dz.perTurn&&dz.ok(),'Surgeon Acolyte: Fabius vivo');
 const fb=u.models.find(x=>x.label==='FABIUS BILE'||/^fabius bile/i.test(x.compName||''));fb.destroyed=true;fb.wounds=0;assert(!dz.ok(),'sin Fabius no aplica');}
{const u=R.makeUnit(db,'TYRANNOFEX',{owner:0});mk(u);assert(u.models[0].mods.dmgZeroOnce&&u.models[0].mods.dmgZeroOnce.used===false,'Resilient Organism intacto');}
console.log('lote362 ok');})().catch(e=>{console.error(e);process.exit(1)});
