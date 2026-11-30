const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
for(const [n,a] of [["DEFF ROLLA BATTLE FORTRESS","Rolling Fortress"],["ARKURIAN STORMHAMMER","Rolling Fortress"],["BANEBLADE","Rolling Fortress"],["FELLBLADE","Rolling Fortress"],["KILL TANK","Rolling Fortress"],["FOETID BLOAT-DRONE WITH HEAVY BLIGHT LAUNCHER","Explosive Blight"]]){
const u=R.makeUnit(db,n,{owner:0});const g=new Game({units:[u],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};UA.install(g);
assert(JSON.stringify(g.unitAbilReport.installed).includes(a),'falta '+a);}
console.log('lote300 ok');