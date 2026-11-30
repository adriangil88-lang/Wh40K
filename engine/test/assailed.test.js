const assert=require('assert');const {Game,U}=require('../index');const R=require('../roster');
(async()=>{const db=R.loadDB();const A=Array.isArray(db)?db:Object.values(db);
 const nm=A.find(x=>(x.faction_keywords||[]).some(k=>/Votann/i.test(k))&&!/VEHICLE|MONSTER/.test((x.keywords||[]).join())).name;
 const u=R.makeUnit(db,nm,{owner:0,count:3});u.location='battlefield';const en=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1,count:5});en.location='battlefield';
 const g=new Game({units:[u,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:5,stratagems:[]});
 g.players[0].detachment='Persecution Prospect'; g.askFn=async(k,p,pl,d)=>k==='guerrillaAdepts'?true:d(); g.unitWithin=()=>false; g.areaPred=()=>()=>false; require('../armyrules').install(g);
 const M0=en.models[0].prof.M;
 for(let i=0;i<2;i++){ await g.trigger('unitSelectedToShoot',u,0); assert.strictEqual(u.flags.shootOnly,en); u.flags.hitUnits=new Set([en]); await g.trigger('afterShooting',u,'ranged'); }
 assert(en._assailed); assert.strictEqual(en.models[0].prof.M,M0-2,'pinned: -2 M a la segunda');
 await g.trigger('startOfShooting',0); assert(!en._assailed&&en.models[0].prof.M===M0);
 console.log('assailed OK');
})().catch(e=>{console.error(e);process.exit(1)});
