const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{
const u=R.makeUnit(db,'GRETCHIN',{owner:0});
const g=new Game({units:[u],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};UA.install(g);await g.trigger('startOfBattle');
const rt=u.models.find(m=>/runtherd/i.test(m.label||m.name));assert(rt.mods&&rt.mods.tOverride,'tOverride en Runtherd');assert.strictEqual(rt.mods.tOverride(u),2,'T2 con Gretchin');
u.models.filter(m=>!/runtherd/i.test(m.label||m.name)).forEach(m=>{m.destroyed=true;m.wounds=0});assert.strictEqual(rt.mods.tOverride(u),null,'sin Gretchin: T normal');
console.log('lote384 ok');})().catch(e=>{console.error(e);process.exit(1)});
