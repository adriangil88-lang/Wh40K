const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
for(const [n,a] of [["PREDATOR ANNIHILATOR","Annihilator"],["VINDICATOR LASER DESTROYER","Annihilator"],["LIEUTENANT WITH COMBI-WEAPON","Evade And Survive"],["UR-025","Evade And Survive"],["PHANTOM TITAN","Towering Wraith"],["REVENANT TITAN","Towering Wraith"],["DREADNOUGHT","Wisdom Of The Ancients"],["GREY KNIGHTS DREADNOUGHT","Wisdom Of The Ancients"],["MANTICORE PLATFORM","Furious Barrage"],["GROT BOMM LAUNCHA","Furious Barrage"]]){
const u=R.makeUnit(db,n,{owner:0});const g=new Game({units:[u],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};UA.install(g);
assert(JSON.stringify(g.unitAbilReport.installed).includes(a),'falta '+a);
if(n.endsWith('TITAN'))assert(u.flags.stratCostMult>=2);}
console.log('lote298 ok');