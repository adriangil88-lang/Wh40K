const assert=require('assert');const {Game,U}=require('../index');const R=require('../roster');
(async()=>{const db=R.loadDB();
 const mk=(o,n,c,x)=>{const u=R.makeUnit(db,n,{owner:o,count:c});u.location='battlefield';U.alive(u).forEach((m,i)=>{m.x=x+i*1.2;m.y=20});return u};
 const dg=mk(0,'PLAGUE MARINES',5,10),en=mk(1,'INTERCESSOR SQUAD',5,14),far=mk(1,'INTERCESSOR SQUAD',5,40);
 const g=new Game({units:[dg,en,far],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});
 g.askFn=async(k,p,pl,d)=>k==='selectPlague'?'Rattlejoint Ague':d();
 require('../armyrules').install(g); g.round=1;
 const T0=en.models[0].prof.T,S0=en.models[0].prof.Sv;
 await g.trigger('startOfBattle'); 
 assert(en._affl,'dentro de 3"..'); // distancia ~2.4" entre bordes
 assert.strictEqual(en.models[0].prof.T,T0-1); assert.strictEqual(en.models[0].prof.Sv,S0+1);
 assert(!far._affl&&far.models[0].prof.T===T0);
 en.models.forEach((m,i)=>m.x=30+i*1.2); await g.trigger('unitMoved',en);
 assert(!en._affl&&en.models[0].prof.T===T0&&en.models[0].prof.Sv===S0,'se revierte al salir del alcance');
 far.flags.afflictedForced=true; await g.trigger('unitMoved',far); assert(far._affl&&far.models[0].prof.T===T0-1,'Afflicted forzado por estratagema'); delete far.flags.afflictedForced; g.players[0].nurgle.refresh(); assert(!far._affl&&far.models[0].prof.T===T0);
 console.log('nurgle OK');
})().catch(e=>{console.error(e);process.exit(1)});
