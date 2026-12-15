const assert=require('assert');const {Game,U}=require('../index');const R=require('../roster');
(async()=>{const db=R.loadDB();
 const mk=(o,n,c,x)=>{const u=R.makeUnit(db,n,{owner:o,count:c});u.location='battlefield';U.alive(u).forEach((m,i)=>{m.x=x+(i%5)*1.3;m.y=20+Math.floor(i/5)*1.3});return u};
 const gs=mk(0,'PURESTRAIN GENESTEALERS',5,10),en=mk(1,'INTERCESSOR SQUAD',5,50);
 const g=new Game({units:[gs,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:5,stratagems:[]}); g.battleSize='STRIKE FORCE';
 let yes=false; g.pointsLimit=[2000,2000]; g.askFn=async(k,p,pl,d)=>k==='cultAmbush'?yes:k==='selectAmbushUnit'?pl.options[0]:d(); require('../armyrules').install(g);
 await g.trigger('startOfBattle'); g.round=1;
 assert.strictEqual(g.players[0].res.RESURGENCE,10,'Strike Force: 10 Resurgence points');
 // v1.7: Purestrain Genestealers (5 modelos) cuestan 2 Resurgence points
 gs.models.forEach(m=>m.destroyed=true); gs.location='destroyed'; await g.trigger('unitDestroyed',gs); assert(!g.units.find(u=>u.flags.inAmbush),'sin gastar no hay unidad'); assert.strictEqual(g.players[0].res.RESURGENCE,10);
 yes=true; await g.trigger('unitDestroyed',gs);
 const nu=g.units.find(u=>u.flags.inAmbush); assert(nu&&nu.location==='reserves'&&U.alive(nu).length===5); assert.strictEqual(g.players[0].ambushMarkers.length,1); assert.strictEqual(g.players[0].res.RESURGENCE,8,'cuesta 2');
 assert(g.canIngress(nu),'Cult Ambush: puede entrar por Strategic Reserves incluso en la ronda 1 (v1.7)');
 const k=g.players[0].ambushMarkers[0];
 en.models.forEach((m,i)=>{m.x=k.x+3+i*1.2;m.y=k.y}); await g.trigger('unitMoved',en); assert.strictEqual(g.players[0].ambushMarkers.length,0,'enemigo a ≤8" retira el marcador');
 await g.trigger('endOfMovement',1); assert(nu.location==='reserves');
 console.log('cultambush OK');
})().catch(e=>{console.error(e);process.exit(1)});
