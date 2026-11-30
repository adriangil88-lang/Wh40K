const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),E=require('../effects');const db=R.loadDB();
(async()=>{const names=['SICARIAN RUSTSTALKERS','TRAJANN VALORIS','CALADIUS GRAV-TANK','SKORPIUS DISINTEGRATOR','SYDONIAN SKATROS'];
const us=names.map(n=>R.makeUnit(db,n,{owner:0}));
const g=new Game({units:us,scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();UA.install(g);
const ins=JSON.stringify(g.unitAbilReport.installed);for(const n of ['Optimised Gait','Captain-General','Advanced Firepower','Blistering Salvoes','Achillan Eye'])assert(ins.includes(n),'falta '+n);
assert(!g.unitAbilReport.skipped.some(x=>/Advanced Firepower|Blistering|Achillan|Gait|Captain-General/.test(JSON.stringify(x))),'skipped');
console.log('lote214 ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
