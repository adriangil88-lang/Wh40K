const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
for(const [n,a] of [['REIVER SQUAD','Fearsome Assault'],['THUNDERWOLF CAVALRY','Thunderous Charge'],['BREACHER TEAM','Breach And Clear'],['CADRE FIREBLADE','Volley Fire'],['FIRESIGHT TEAM','Precise Targeting'],['PIRANHAS','Drone Harassment Tactics']]){
const u=R.makeUnit(db,n,{owner:0});const g=new Game({units:[u],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};UA.install(g);
assert(JSON.stringify(g.unitAbilReport.installed).includes(a),'falta '+a);}
console.log('lote269 ok');
