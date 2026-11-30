const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{const p=R.makeUnit(db,'PROSECUTORS',{owner:0}),x=R.makeUnit(db,'X-101',{owner:0});
const g=new Game({units:[p,x],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();UA.install(g);
const ef=u=>(g.activeEffects||[]).filter(e=>e.target===u).flatMap(e=>e.ops);
assert(ef(p).filter(o=>o.k==='atk.abil'&&o.cond&&o.cond.kw[0]==='PSYKER').length===2,'Purity');
const mk=ef(x).filter(o=>o.k==='atk.mod'&&o.self&&o.self.led);assert(mk.length===2,'Mindlock '+mk.length);console.log('lote210 ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
