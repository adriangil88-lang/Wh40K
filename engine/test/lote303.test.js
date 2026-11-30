const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
for(const [n,a] of [["LADY MALYS","Mind Like A Steel Trap"],["RAVENWING DARKSHROUD","Icon Of Old Caliban"],["LORD DISCORDANT ON HELSTALKER","Spirit Thief"],["COMMANDER DANTE","Warden Of The Imperium"],["SAMMAEL","Grand Master Of The Ravenwing"]]){
const u=R.makeUnit(db,n,{owner:0});const g=new Game({units:[u],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};UA.install(g);
assert(JSON.stringify(g.unitAbilReport.installed).includes(a),'falta '+a);}
console.log('lote303 ok');