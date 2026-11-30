const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
for(const [n,a] of [['KRIEG HEAVY WEAPONS SQUAD','Final Duty']]){
const u=R.makeUnit(db,n,{owner:0});const g=new Game({units:[u],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};UA.install(g);
assert(JSON.stringify(g.unitAbilReport.installed).includes(a),'falta '+a);
const gw=u.models.find(m=>/heavy weapons gunner/i.test(m.compName)),fc=u.models.find(m=>/fire coordinator/i.test(m.compName));
assert.strictEqual(u.flags.sofOnDeathFn(gw),3);assert.strictEqual(u.flags.sofOnDeathFn(fc),null);}
console.log('lote315 ok');