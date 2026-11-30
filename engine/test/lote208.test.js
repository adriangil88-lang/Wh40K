const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{const names=['CUSTODIAN WARDENS','FULGURITE ELECTRO-PRIESTS','ALEYA','DIRE AVENGERS'];const us=names.map(n=>R.makeUnit(db,n,{owner:0}));
const g=new Game({units:us,scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();UA.install(g);
const ef=(u)=>(g.activeEffects||[]).filter(e=>e.target===u).flatMap(e=>e.ops);
assert(ef(us[0]).some(o=>o.k==='def.mod'&&o.cond==='S>T'&&o.defLed),'Resolute Will');
assert(ef(us[1]).some(o=>o.k==='def.mod'&&o.defLed&&!o.cond),'Electro-Infusion');
assert(ef(us[2]).filter(o=>o.k==='atk.mod').length===2,'Tenacious Spirit');
assert(ef(us[3]).some(o=>o.k==='atk.abil'&&o.cond&&o.cond.halfRange),'Bladestorm');console.log('lote208 ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
