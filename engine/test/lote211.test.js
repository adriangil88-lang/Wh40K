const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{const k=R.makeUnit(db,'KASTELAN ROBOTS',{owner:0}),d=R.makeUnit(db,'CYBERNETICA DATASMITH',{owner:0});
const g=new Game({units:[k,d],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(kk,p,pl,df)=>df();UA.install(g);
const dm=d.models[0],km=k.models[0];
assert(!(k.flags.fnpDyn&&k.flags.fnpDyn(dm)),'sin unir no');
k.components=[{unit:d,role:'leader',keywords:['CYBERNETICA DATASMITH']}];
assert.strictEqual(k.flags.fnpDyn(dm),4,'líder 4+');assert(!k.flags.fnpDyn(km),'guardaespaldas no');console.log('lote211 ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
