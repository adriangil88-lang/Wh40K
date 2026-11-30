const assert=require('assert');const {Game,U}=require('../index');const R=require('../roster');
(async()=>{const db=R.loadDB();const A=Array.isArray(db)?db:Object.values(db);
 const names=A.filter(x=>(x.faction_keywords||[]).some(k=>/Mechanicus/i.test(k))).map(x=>x.name);
 const mk=(o,n,c,x)=>{const u=R.makeUnit(db,n,{owner:o,count:c});u.location='battlefield';U.alive(u).forEach((m,i)=>{m.x=x+(i%5)*1.3;m.y=20+Math.floor(i/5)*1.3});return u};
 const a=mk(0,names[0]||'ARCHAEOPTER FUSILAVE',5,10),en=mk(1,'INTERCESSOR SQUAD',5,14);
 const g=new Game({units:[a,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:5,stratagems:[]});
 g.askFn=async(k,p,pl,d)=>k==='selectImperative'?'Protector Imperative':d();require('../armyrules').install(g);
 await g.trigger('startOfRound'); assert(g.activeEffects.some(e=>e.target===a&&/Protector/.test(e.stratagem))); console.log('imperatives OK',names[0]||'ARCHAEOPTER FUSILAVE');
})().catch(e=>{console.error(e);process.exit(1)});
