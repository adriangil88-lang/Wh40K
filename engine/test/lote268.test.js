const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
for(const [n,a] of [['APOTHECARY ON BIKE','Narthecium'],['MARNEUS CALGAR IN ARMOUR OF ANTILOCHUS','Master Tactician'],['ASSAULT INTERCESSORS WITH JUMP PACKS','Hammer Of Wrath'],['WARTRAKKS','Drive-By Dakka'],['PEDRO KANTOR','Oath Of Rynn']]){
const u=R.makeUnit(db,n,{owner:0});const g=new Game({units:[u],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};UA.install(g);
assert(JSON.stringify(g.unitAbilReport.installed).includes(a),'falta '+a);}
console.log('lote268 ok');
