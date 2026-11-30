const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
for(const [n,a] of [['WOLF GUARD BATTLE LEADER','Tempered Ferocity'],['FALCHION','Titan-Killer'],['CRISIS FIREKNIFE BATTLESUITS','Fireknife'],['CHAPLAIN WITH JUMP PACK','Exhortation Of Rage'],['STORMSURGE','Support System']]){
const u=R.makeUnit(db,n,{owner:0});const g=new Game({units:[u],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};UA.install(g);
assert(JSON.stringify(g.unitAbilReport.installed).includes(a),'falta '+a);assert((g.activeEffects||[]).some(e=>e.stratagem===a&&e.ops.length>0),'sin efecto '+a);}
console.log('lote346 ok');