const assert=require('assert');const {Game,U}=require('../index');const R=require('../roster');
(async()=>{const db=R.loadDB();
 const mk=(o,n,c,x)=>{const u=R.makeUnit(db,n,{owner:o,count:c});u.location='battlefield';U.alive(u).forEach((m,i)=>{m.x=x+(i%5)*1.3;m.y=20+Math.floor(i/5)*1.3});return u};
 const gs=mk(0,'PURESTRAIN GENESTEALERS',5,10),en=mk(1,'INTERCESSOR SQUAD',5,50);
 const g=new Game({units:[gs,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:5,stratagems:[]});
 g.pointsLimit=[2000,2000]; g.askFn=async(k,p,pl,d)=>k==='cultAmbush'?true:k==='selectAmbushUnit'?pl.options[0]:d(); require('../armyrules').install(g);
 await g.trigger('startOfBattle'); g.round=1;
 const d6=g.dice.d6; g.dice.d6=()=>3; // 3+1 (ronda 1) = 4 → fallo
 gs.models.forEach(m=>m.destroyed=true); gs.location='destroyed'; await g.trigger('unitDestroyed',gs); assert(!g.units.find(u=>u.flags.inAmbush),'4 no basta');
 g.dice.d6=()=>4; // 4+1 = 5 → éxito
 await g.trigger('unitDestroyed',gs);
 const nu=g.units.find(u=>u.flags.inAmbush); assert(nu&&nu.location==='reserves'&&U.alive(nu).length===5); assert.strictEqual(g.players[0].ambushMarkers.length,1);
 const k=g.players[0].ambushMarkers[0];
 // enemigo termina un movimiento a <=9" del marcador → se retira
 en.models.forEach((m,i)=>{m.x=k.x+3+i*1.2;m.y=k.y}); await g.trigger('unitMoved',en); assert.strictEqual(g.players[0].ambushMarkers.length,0);
 // sin marcador no hay ingress
 await g.trigger('endOfMovement',1); assert(nu.location==='reserves');
 console.log('cultambush OK');
})().catch(e=>{console.error(e);process.exit(1)});
