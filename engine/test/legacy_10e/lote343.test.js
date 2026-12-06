const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
const names=[['REMOTE SENSOR TOWER','Orbital Comms Array'],['BRUTALIS DREADNOUGHT','Brutalis Charge'],['TARANTULA AIR DEFENCE BATTERY','Sentry Programming'],['FIRESTRIKE SERVO-TURRETS','Sentinel Protocols'],['IRONKIN STEELJACKS WITH HEAVY VOLKANITE','Purge Response'],['SPOROCYST','Hive Defences']];
for(const [n,a] of names){const u=R.makeUnit(db,n,{owner:0});const g=new Game({units:[u],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};UA.install(g);
assert(JSON.stringify(g.unitAbilReport.installed).includes(a),'falta '+a);}
console.log('lote343 ok');