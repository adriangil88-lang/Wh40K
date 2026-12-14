// v1.7 Achilles Ridgerunners: Spotter (BS 3+, +6" detección a un objetivo a ≤24") y Survey Augur ([IGNORES COVER] vs. la unidad objetivo para GENESTEALER CULTS)
const assert=require('assert');const R=require('../roster'),{Game,U}=require('../index'),UA=require('../unitabil'),T=require('../terrain');const db=R.loadDB();
const mk=(o,n,x,opts={})=>{const u=R.makeUnit(db,n,{owner:o,...opts});u.location='battlefield';U.alive(u).forEach((m,i)=>{m.x=x+i*2;m.y=20;m.onBattlefield=true;});return u;};
(async()=>{
 const rr=mk(0,'ACHILLES RIDGERUNNERS',10,{count:2,gear:['spotter','survey augur']});
 const en=mk(1,'INTERCESSOR SQUAD',30);
 const g=new Game({units:[rr,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>k==='selectEnemyUnit'?pl.units[0]:d();UA.install(g);await g.trigger('startOfBattle');
 const sp=rr.models[0],sa=rr.models[1];assert(sp.gear==='spotter'&&sa.gear==='survey augur');
 const rng=sp.weapons.filter(w=>!w.melee);assert(rng.length&&rng.every(w=>/^[0-9]\+$/.test(String(w.skill))?+String(w.skill)[0]<=3:true),'Spotter: BS 3+ '+JSON.stringify(rng.map(w=>w.skill)));
 assert(sa.weapons.some(w=>!w.melee&&String(w.skill)==='4+'),'el otro modelo conserva su BS');
 const d0=en.models[0].mods.detectionRange;g.phase='shooting';await g.trigger('unitSelectedToShoot',rr,0);
 assert.strictEqual((en.models[0].mods.detectionRange??15),(d0??15)+6,'+6" detección');
 en.flags.attackedBy=new Map([[rr,g.turn+':'+g.phase]]);await g.trigger('afterShooting',rr);
 assert((en._icf||[]).length===1,'Survey Augur: IGNORES COVER registrado');
 assert.strictEqual((en.models[0].mods.detectionRange??15),(d0??15),'tras disparar termina el +6"');
 await g.trigger('endOfPhase');assert.strictEqual((en._icf||[]).length,0,'termina al final de la fase');
 const plain=mk(0,'ACHILLES RIDGERUNNERS',10);assert(!plain.models[0].gear,'sin equipo por defecto');
 console.log('ridgerunner_wargear ok');
})().catch(e=>{console.error(e);process.exit(1)});
