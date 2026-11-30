const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
const us=['WYCHES','SANCTIFIERS','APOTHECARY'].map(n=>R.makeUnit(db,n,{owner:0}));
const g=new Game({units:us,scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};UA.install(g);
const inst=g.unitAbilReport.installed.map(x=>x[0]+'::'+x[1]);
for(const k of ['WYCHES::No Escape','SANCTIFIERS::Ministorum Sermon','APOTHECARY::Gene-Seed Recovery'])assert(inst.some(x=>x.startsWith(k)),k);
assert(us[0].flags.forceDesperateOnEnemies&&us[0].flags.hazardMinusShocked&&us[0].flags.forceDesperateExcl.includes('VEHICLE'));
console.log('lote129 ok');
