const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),EF=require('../effects');const db=R.loadDB();
(async()=>{
const l=R.makeUnit(db,'WURRBOY',{owner:0}),b=R.makeUnit(db,'BOYZ',{owner:0});
const g=new Game({units:[l,b],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};UA.install(g);
g.attachUnits(b,l);await g.trigger('startOfBattle');
const w=l.models.find(m=>m.weapons.some(x=>/Eyez of Mork/i.test(x.name))).weapons.find(x=>/Eyez of Mork/i.test(x.name)),m0=l.models.find(m=>m.weapons.includes(w));
const n=EF.attacksBonus(g,b,w,m0);assert.strictEqual(n,2*Math.floor(b.models.filter(x=>!x.destroyed).length/5),'+2 por cada 5 modelos: '+n);
assert(n>=4,'unidad de 11: +4');
console.log('lote370 ok');})().catch(e=>{console.error(e);process.exit(1)});
