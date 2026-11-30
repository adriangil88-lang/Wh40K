const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
for(const [n,a] of [['PLASMA OBLITERATOR','Emergency Plasma Vents'],['TYRANNOFEX','Resilient Organism']]){
const u=R.makeUnit(db,n,{owner:0});const g=new Game({units:[u],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};UA.install(g);
assert(JSON.stringify(g.unitAbilReport.installed).includes(a),'falta '+a);
if(n==='TYRANNOFEX')assert(u.models.every(m=>m.mods.dmgZeroOnce&&!m.mods.dmgZeroOnce.used));else assert(u.models.every(m=>m.mods.fnpHazard===4));}
console.log('lote293 ok');
