const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{for(const [n,a] of [['SAMMAEL','Cut Off Their Escape'],['GOLIATH ROCKGRINDER','Grinding Line-Breaker']]){
const u=R.makeUnit(db,n,{owner:0});const g=new Game({units:[u],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};UA.install(g);
assert(JSON.stringify(g.unitAbilReport.installed).includes(a),'falta '+a);
u.location='battlefield';await g.trigger('startOfRound');assert(u.flags.forceDesperateOnEnemies,'flag '+a);}
console.log('lote260 ok');})().catch(e=>{console.error(e);process.exit(1)});
