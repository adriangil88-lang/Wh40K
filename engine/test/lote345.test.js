const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
for(const [n,a] of [['ARJAC ROCKFIST','Champion Of The Kingsguard'],['WOLF SCOUTS','Deadly Stalkers'],['TOR GARADON','Siege Captain'],['DARNATH LYSANDER','Icon Of Obstinacy']]){
const u=R.makeUnit(db,n,{owner:0});const g=new Game({units:[u],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};UA.install(g);
assert(JSON.stringify(g.unitAbilReport.installed).includes(a),'falta '+a);assert((g.activeEffects||[]).some(e=>e.stratagem===a&&e.ops.length>0),'sin efecto '+a);}
console.log('lote345 ok');