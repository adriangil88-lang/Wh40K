const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
for(const [n,a] of [['WARBOSS','Might Is Right'],['ASSAULT INTERCESSOR SQUAD','Targeted Intercession'],['VANGUARD VETERAN SQUAD WITH JUMP PACKS','Vanguard Assault'],['RAGNAR BLACKMANE','Battle-Lust'],['BLADE CHAMPION','Martial Inspiration'],['KNIGHT-CENTURA',"Seeker's Instincts"]]){
const u=R.makeUnit(db,n,{owner:0});const g=new Game({units:[u],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};UA.install(g);
assert(JSON.stringify(g.unitAbilReport.installed).includes(a),'falta '+a);}
console.log('lote329 ok');