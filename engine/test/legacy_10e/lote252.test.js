const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{for(const [n,a] of [['QUARTERMASTER CADRE SQUAD','Mindlock'],['BLIGHTLORD TERMINATORS','Blistering Fusillade'],['HORTICULOUS SLIMUX','Seed The Garden Of Nurgle']]){
const u=R.makeUnit(db,n,{owner:0});const g=new Game({units:[u],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};UA.install(g);
assert(JSON.stringify(g.unitAbilReport.installed).includes(a),'falta '+a);}
console.log('lote252 ok');})().catch(e=>{console.error(e);process.exit(1)});
