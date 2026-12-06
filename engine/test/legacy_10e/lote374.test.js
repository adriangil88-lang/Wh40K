const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),EF=require('../effects');const db=R.loadDB();
(async()=>{
const w=R.makeUnit(db,'WARBOSS',{owner:0}),b=R.makeUnit(db,'BOYZ',{owner:0});
const g=new Game({units:[w,b],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};UA.install(g);await g.trigger('startOfBattle');
const m=w.models[0],mw=m.weapons.find(x=>!/\b(slugga|shoota|kombi|rokkit)/i.test(x.name)&&x.range===undefined||/choppa|klaw|close/i.test(x.name))||m.weapons[m.weapons.length-1];
const n0=EF.attacksBonus(g,w,mw,m);w.flags.riledUp=true;await g.trigger('startOfCommand').catch(()=>{});const n1=EF.attacksBonus(g,w,mw,m);
assert.strictEqual(n1-n0,4,'+4 con Waaagh');
g.attachUnits(b,w);const m2=EF.attacksBonus(g,b,mw,m);b.flags.riledUp=true;await g.trigger('startOfCommand').catch(()=>{});
assert.strictEqual(EF.attacksBonus(g,b,mw,m)-m2,4,'+4 en el anfitrión solo para el modelo');
console.log('lote374 ok');})().catch(e=>{console.error(e);process.exit(1)});
