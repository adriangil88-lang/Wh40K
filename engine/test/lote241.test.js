const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),U=require('../unit'),E=require('../effects');const db=R.loadDB();
(async()=>{const mk=(n,o=0)=>R.makeUnit(db,n,{owner:o});const tb=mk('TORMENTBRINGER'),ks=mk('KEEPER OF SECRETS'),dl=mk('CHAOS CERASTUS KNIGHT LANCER'),kd=mk('WAR DOG EXECUTIONER'),kr=mk('KNIGHT DESECRATOR'),en=mk('BATTLE SISTERS SQUAD',1);
const g=new Game({units:[tb,ks,dl,kd,kr,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();UA.install(g);
assert(U.unitKeywords(ks).has('SLAANESH')&&U.unitKeywords(ks).has('LEGIONES DAEMONICA'),'keywords Keeper');
const place=(u,x,y)=>{u.location='battlefield';u.models.forEach((m,i)=>{m.x=x+(i%5)*0.5;m.y=y;m.onBattlefield=true;});};
place(tb,10,10);place(ks,14,10);place(en,40,30);
const w=ks.models[0].weapons.find(x=>x.range==='Melee');const run=()=>{const a={S:6,D:2,AP:0,skill:3,hitMod:0,sustained:0};E.modifyAttack(g,ks,en,w,a,true,ks.models[0]);return a;};
const near=run();assert((near.sustained||0)>=1,'Sustained Hits 1 cerca de Tormentbringer');
place(ks,30,10);const far=run();assert.strictEqual(far.sustained||0,0,'sin aura lejos');
// War Dog: Dark Fervour por modelo
assert(U.unitKeywords(kd).has('WAR DOG'),'WAR DOG kw');place(dl,10,20);place(kd,12,20);const rw=kd.models[0].weapons.find(x=>x.range!=='Melee');
const ar=()=>{const a={S:5,D:1,AP:0,skill:4,hitMod:0};E.modifyAttack(g,kd,en,rw,a,false,kd.models[0]);return a;};
const wd=ar();place(kd,40,20);const wf=ar();
place(kr,16,20);place(kd,12,20);const wn=ar();place(kd,40,20);const wo=ar();assert.strictEqual(wn.rrHit,1,'Taskmaster: repite 1 cerca');assert(!wo.rrHit,'sin aura lejos');
console.log('lote241 ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
