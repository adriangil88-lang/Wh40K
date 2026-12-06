const assert=require('assert');const {Game,U}=require('../index');const R=require('../roster');
(async()=>{const db=R.loadDB();
 const mk=(o,n,c,x)=>{const u=R.makeUnit(db,n,{owner:o,count:c});u.location='battlefield';U.alive(u).forEach((m,i)=>{m.x=x+(i%5)*1.3;m.y=20+Math.floor(i/5)*1.3});return u};
 // World Eaters
 let we=mk(0,'KHORNE BERZERKERS',5,10),en=mk(1,'INTERCESSOR SQUAD',5,40);
 let g=new Game({units:[we,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});
 let picked=[];g.askFn=async(k,p,pl,d)=>{if(k==='selectBlessing'){const c=pl.options[0]||null;if(c)picked.push(c.label);return c}return d()};require('../armyrules').install(g);
 await g.trigger('startOfRound'); console.log('blessings',picked);
 // CSM
 const cs=mk(0,'CHAOS BIKERS',5,10),en2=mk(1,'INTERCESSOR SQUAD',5,40);
 g=new Game({units:[cs,en2],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});
 g.askFn=async(k,p,pl,d)=>k==='darkPact'?true:k==='selectPactAbility'?'SUSTAINED HITS 1':d();require('../armyrules').install(g);g.phase='shooting';
 await g.trigger('unitSelectedToShoot',cs,0); assert(g.activeEffects.some(e=>/Dark Pact – SUSTAINED/.test(e.stratagem))); console.log('chaos OK');
})().catch(e=>{console.error(e);process.exit(1)});
(async()=>{const R2=require('../roster');const db=R2.loadDB();const A=Array.isArray(db)?db:Object.values(db);
 const nm=A.find(x=>(x.faction_keywords||[]).includes("Emperor's Children")&&(x.rules.faction||[]).includes('Thrill Seekers')&&A.filter(y=>y.name===x.name).length===1).name;
 const mk=(o,n,c,x)=>{const u=R2.makeUnit(db,n,{owner:o,count:c});u.location='battlefield';U.alive(u).forEach((m,i)=>{m.x=x+(i%5)*1.3;m.y=20+Math.floor(i/5)*1.3});return u};
 const ec=mk(0,nm,5,10),a=mk(1,'INTERCESSOR SQUAD',5,20),b=mk(1,'INTERCESSOR SQUAD',5,24);
 const g=new Game({units:[ec,a,b],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});require('../armyrules').install(g);
 g.tf(ec).advanced=true; g.phase='shooting'; g.noteTargeted(a,[b]);
 assert(g.targetBanned(ec,b,'shoot'),'b fue objetivo de otra unidad'); assert(!g.targetBanned(ec,a,'shoot')); console.log('thrill OK',nm);
})().catch(e=>{console.error(e);process.exit(1)});
