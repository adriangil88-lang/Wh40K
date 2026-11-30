const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{const l=R.makeUnit(db,'TECH-PRIEST DOMINUS',{owner:0}),h=R.makeUnit(db,'FULGURITE ELECTRO-PRIESTS',{owner:0}),o=R.makeUnit(db,'DIRE AVENGERS',{owner:0});
const g=new Game({units:[l,h,o],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();UA.install(g);
const m=h.models[0];assert.strictEqual(h.flags.fnpDyn(m),null,'sin líder: nada');
h.components=[{unit:l,role:'leader',keywords:['CHARACTER']}];assert.strictEqual(h.flags.fnpDyn(m),4,'Electro-Priests 4+');
o.components=[{unit:l,role:'leader',keywords:['CHARACTER']}];assert.strictEqual(o.flags.fnpDyn(o.models[0]),5,'otros 5+');console.log('lote209 ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
