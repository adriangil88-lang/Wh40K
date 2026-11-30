const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),E=require('../effects'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{const wl=R.makeUnit(db,'WARLOCK CONCLAVE',{owner:0}),far=R.makeUnit(db,'FARSEER',{owner:0}),en=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});
const g=new Game({units:[wl,far,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();UA.install(g);
[wl,far,en].forEach(u=>{u.location='battlefield';});wl.models.forEach((m,i)=>{m.x=10+i*1.2;m.y=10;m.onBattlefield=true;});far.models.forEach(m=>{m.x=12;m.y=11;m.onBattlefield=true;});en.models.forEach((m,i)=>{m.x=30+i;m.y=10;m.onBattlefield=true;});
await g.trigger('unitSelectedToShoot',wl,0);
const w=wl.models[0].weapons.find(x=>/destructor/i.test(x.name));assert.ok(w,'Destructor');
const bonus=E.attacksBonus(g,wl,w,wl.models[0]);assert.ok(bonus>=1&&bonus<=2,'+A por psíquicos cercanos: '+bonus);
const atk={S:w.S||4,AP:0,D:1,skill:3,hitMod:0,woundMod:0};E.modifyAttack(g,wl,en,w,atk,false,wl.models[0]);assert.ok(atk.S>(typeof w.S==='number'?w.S:4)-0,'+S');
// Super-Heavy Walker
const kr=R.makeUnit(db,'KYTAN RAVAGER',{owner:0});const g2=new Game({units:[kr],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g2.notify=async()=>{};UA.install(g2);assert.ok(kr.flags.mtm&&kr.flags.mtm.excl.includes('TITANIC'));
console.log('lote172 ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
