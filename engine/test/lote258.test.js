const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
for(const [n,a] of [['FLAYED ONES','Flesh Hunger'],['LOKHUST LORD','Driven By Hatred'],['CANIS REX','Legendary Freeblade'],["C'TAN SHARD OF THE VOID DRAGON",'Matter Absorption'],['CATACOMB COMMAND BARGE','Advanced Quantum Shielding'],['ABERRANTS','Hulking Bodyguards'],['LYCHGUARD','Guardian Protocols']]){
const u=R.makeUnit(db,n,{owner:0});const g=new Game({units:[u],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};UA.install(g);
assert(JSON.stringify(g.unitAbilReport.installed).includes(a),'falta '+a);}
console.log('lote258 ok');
