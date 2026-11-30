const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
for(const [n,a] of [['SPINDLE DRONES','Threat Level Rising'],['RUBRIC MARINES','Bringers Of Change'],['REPENTIA SQUAD','Overseer Of Redemption']]){
const u=R.makeUnit(db,n,{owner:0});const g=new Game({units:[u],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};UA.install(g);
assert(JSON.stringify(g.unitAbilReport.installed).includes(a),'falta '+a);assert((g.activeEffects||[]).some(e=>e.stratagem===a&&e.ops.length>0),'sin efecto '+a);}
console.log('lote348 ok');