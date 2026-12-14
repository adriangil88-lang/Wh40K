// v1.7 Asuryani: Star Engines vuelve al Codex: al elegir un VEHICLE para un Normal move, +D6+1" al Movimiento hasta fin de fase
const assert=require('assert');const {Game,U}=require('../index');const R=require('../roster');
(async()=>{const db=R.loadDB();const A=Array.isArray(db)?db:Object.values(db);
 const v=A.find(x=>(x.faction_keywords||[]).includes('Asuryani')&&(x.keywords||[]).map(k=>k.toUpperCase()).includes('VEHICLE')&&(x.rules.faction||[]).some(f=>f.replace(':','')==='Battle Focus'));assert(v,'vehículo Asuryani con Battle Focus');
 const u=R.makeUnit(db,v.name,{owner:0});u.location='battlefield';U.alive(u).forEach((m,i)=>{m.x=10+i*3;m.y=20});
 const en=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});en.location='battlefield';U.alive(en).forEach((m,i)=>{m.x=40+i;m.y=20});
 const g=new Game({units:[u,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});
 g.askFn=async(k,p,pl,d)=>k==='agileManoeuvre'?pl.name==='Star Engines':d();g.notify=async()=>{};require('../armyrules').install(g);g.pointsLimit=[2000,2000];g.phase='movement';
 await g.trigger('startOfRound');const M=u.models[0].prof.M;
 await g.trigger('unitSelectedToMove',u,'advance',0);assert.strictEqual(u.models[0].prof.M,M,'no en avance');
 await g.trigger('unitSelectedToMove',u,'normal',0);const d=u.models[0].prof.M-M;assert(d>=2&&d<=7,'+D6+1 = '+d);assert.strictEqual(g.players[0].res.BF,3);
 console.log('star_engines ok');
})().catch(e=>{console.error(e);process.exit(1)});
