const assert=require('assert');const {Game,U}=require('../index');const R=require('../roster');
(async()=>{const db=R.loadDB();const A=Array.isArray(db)?db:Object.values(db);
 const nm=A.find(x=>(x.faction_keywords||[]).some(k=>/^Drukhari$/i.test(k))).name;
 const u=R.makeUnit(db,nm,{owner:0,count:1});u.location='battlefield';const en=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1,count:5});en.location='battlefield';
 const g=new Game({units:[u,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:5,stratagems:[]});
 g.askFn=async(k,p,pl,d)=>d(); require('../armyrules').install(g);
 await g.trigger('startOfCommand',0); await g.trigger('unitDestroyed',en); await g.trigger('battleShockFailed',en); await g.trigger('battleShockFailed',u);
 assert.strictEqual(g.players[0].res.PAIN,3); console.log('drukhari OK');
})().catch(e=>{console.error(e);process.exit(1)});
