const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
for(const [n,a] of [['FULGRIM','Serpentine'],['WRAITHKNIGHT WITH GHOSTGLAIVE','Titanic Agility'],['CANOPTEK SCARAB SWARMS','Chittering Swarm']]){
const u=R.makeUnit(db,n,{owner:0});const g=new Game({units:[u],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};UA.install(g);
assert(JSON.stringify(g.unitAbilReport.installed).includes(a),'falta '+a);
if(n==='FULGRIM')assert(u.models.every(m=>m.mods.moveOver4));if(n.startsWith('WRAITH'))assert(u.models.every(m=>m.mods.moveThroughAll));}
console.log('lote295 ok');
