const assert=require('assert');const {Game,U}=require('../index');const R=require('../roster');
(async()=>{const db=R.loadDB();
 const mk=(o,n,c,x)=>{const u=R.makeUnit(db,n,{owner:o,count:c});u.location='battlefield';U.alive(u).forEach((m,i)=>{m.x=x+(i%5)*1.3;m.y=20+Math.floor(i/5)*1.3});return u};
 const a=mk(0,'INTERCESSOR SQUAD',5,10),cap=mk(0,'CAPTAIN',1,14),en=mk(1,'INTERCESSOR SQUAD',5,40);
 const g=new Game({units:[a,cap,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:5,stratagems:[]});
 g.askFn=async(k,p,pl,d)=>k==='selectDoctrine'?'tactical':d();require('../armyrules').install(g);
 await g.trigger('startOfBattle'); assert(g.players[0].warlord,'warlord');
 await g.trigger('startOfCommand',0); assert.deepStrictEqual(a.flags.doctrines,['tactical']);
 const cp=g.players[0].cp; await g.trigger('startOfRound'); console.log('cp',cp,'->',g.players[0].cp);
 g.askFn=async(k,p,pl,d)=>k==='selectDoctrine'?'tactical':d(); await g.trigger('startOfCommand',0); // tactical ya usada → no puede repetirse
 console.log('doctrines OK', a.flags.doctrines);
})().catch(e=>{console.error(e);process.exit(1)});
