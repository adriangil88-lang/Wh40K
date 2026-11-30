const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),U=require('../unit');const db=R.loadDB();
(async()=>{const mk=(n,o=0)=>R.makeUnit(db,n,{owner:o});const bh=mk('BLUE HORRORS'),zk=mk('ZARAKYNEL'),tb=mk('TORMENTBRINGER'),sk=mk('SKULLMASTER'),ks=mk('KEEPER OF SECRETS'),en=mk('BATTLE SISTERS SQUAD',1),far=mk('BATTLE SISTERS SQUAD',1);
const g=new Game({units:[bh,zk,tb,sk,ks,en,far],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});const msgs=[];g.notify=async m=>msgs.push(m);g.ask=async(k,p,pl,d)=>d();UA.install(g);
const place=(u,x,y)=>{u.location='battlefield';u.models.forEach((m,i)=>{m.x=x+(i%5)*0.5;m.y=y+Math.floor(i/5)*0.5;m.onBattlefield=true;});};
place(bh,10,10);place(zk,30,30);place(tb,32,30);place(sk,50,10);place(ks,35,30);place(en,13,10);place(far,45,40);
const ld0=en.models[0].prof.Ld,ldF=far.models[0].prof.Ld;
await g.trigger('endOfPhase');assert.strictEqual(en.models[0].prof.Ld,ld0+1,'Ld peor cerca de Blue Horrors');assert.strictEqual(far.models[0].prof.Ld,ldF);
en.models.forEach(m=>{m.x=40;m.y=2;});await g.trigger('endOfPhase');assert.strictEqual(en.models[0].prof.Ld,ld0,'aura retirada al alejarse');
// Emissary: repetir battle-shock para Keeper (SLAANESH) a 6" de Zarakynel
assert(g.bsRerollFns&&g.bsRerollFns.some(f=>f(ks)),'Keeper puede repetir BS');assert(!g.bsRerollFns.some(f=>f(bh)),'Blue Horrors (Tzeentch) no');
assert.strictEqual(tb.flags.lingerOnDeath,1);
// Devastating Charge
place(en,52,10.5);g.dice.twoD6=()=>2;await g.trigger('chargeMoveEnded',sk,0);assert.strictEqual(en.battleShocked,true,'enemigo enganchado en battle-shock');
console.log('lote242 ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
