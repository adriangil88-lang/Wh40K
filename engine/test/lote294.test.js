const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
for(const [n,a] of [['CARAB CULLN THE RISEN','Death-Hold'],['MANDRAKES','Shade Weavers'],['EINHYR HEARTHGUARD','Decisive Destruction'],['RHINO PRIMARIS','Orbital Comms Array']]){
const u=R.makeUnit(db,n,{owner:0});const g=new Game({units:[u],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};UA.install(g);
assert(JSON.stringify(g.unitAbilReport.installed).includes(a),'falta '+a);
if(n.startsWith('CARAB'))assert(u.models.every(m=>m.mods.noEngHitPenalty));}
console.log('lote294 ok');
