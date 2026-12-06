const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
for(const [n,a] of [['KNARLOC RIDERS','Thunderous Pounce'],['KROOTOX RAMPAGERS','Kroot Linebreakers'],['EINHYR CHAMPION','Mass Driver Accelerators'],['CONTEMPTOR-ACHILLUS DREADNOUGHT','Dread Foe']]){
const u=R.makeUnit(db,n,{owner:0});const g=new Game({units:[u],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};UA.install(g);
assert(JSON.stringify(g.unitAbilReport.installed).includes(a),'falta '+a);}
console.log('lote330 ok');