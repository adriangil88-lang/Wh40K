const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),U=require('../unit');const db=R.loadDB();
for(const [n,a] of [['ULTRAMARINES HONOUR GUARD','Astartes Banner'],['RAVENWING COMMAND SQUAD','Astartes Banner'],['DAEMON PRINCE OF NURGLE','Miasma Of Pestilence']]){
const u=R.makeUnit(db,n,{owner:0});const g=new Game({units:[u],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};UA.install(g);
assert(JSON.stringify(g.unitAbilReport.installed).includes(a),'falta '+a);}
{const u=R.makeUnit(db,'ULTRAMARINES HONOUR GUARD',{owner:0});const g=new Game({units:[u],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};UA.install(g);
assert(u.models.some(m=>/ancient/i.test(m.compName||'')),'compName ancient');assert(u.flags.ocBonusFn(u.models[0])===1);}
console.log('lote296 ok');
