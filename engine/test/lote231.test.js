const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{const gk=R.makeUnit(db,'GREY KNIGHTS TERMINATOR SQUAD',{owner:0}),wl=R.makeUnit(db,'WARLOCK',{owner:0});
const g=new Game({units:[gk,wl],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();UA.install(g);
assert.strictEqual(wl.flags.chargePenalty,2);
const n0=(g.activeEffects||[]).length;await g.trigger('unitMoved',gk,'normal');assert.strictEqual((g.activeEffects||[]).length,n0,'solo con carga');
await g.trigger('unitMoved',gk,'charge');assert(g.activeEffects.some(e=>e.stratagem==='Hammerhand (Psychic)'||/Hammerhand/.test(e.stratagem)),'Lethal Hits tras cargar');
console.log('lote231 ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
