const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{
// Stanchion Of Holy Martyrs
{const img=R.makeUnit(db,'IMAGIFIER',{owner:0}),sis=R.makeUnit(db,'BATTLE SISTERS SQUAD',{owner:0});
 const g=new Game({units:[img,sis],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();UA.install(g);
 [img,sis].forEach(u=>{u.location='battlefield';u.models.forEach((m,i)=>{m.x=10+i;m.y=10;m.onBattlefield=true;});});
 const sv0=sis.models[1].prof.Sv;assert.ok(sv0>2);
 g.attachUnits(sis,img);await g.trigger('startOfRound');
 assert.strictEqual(sis.models[1].prof.Sv,2,'Sv 2+');assert.ok(sis.models[1].prof.InSv<=4,'4++');
 for(const m of img.models){m.destroyed=true;m.wounds=0;m.onBattlefield=false;}
 await g.trigger('modelDestroyed');assert.strictEqual(sis.models[1].prof.Sv,sv0,'Sv restaurada al morir el líder');}
// Holy Judgement
{const dae=R.makeUnit(db,'DAEMONIFUGE',{owner:0}),en=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});
 const g=new Game({units:[dae,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();UA.install(g);
 [dae,en].forEach(u=>{u.location='battlefield';});dae.models.forEach(m=>{m.x=10;m.y=10;m.onBattlefield=true;});en.models.forEach((m,i)=>{m.x=15+i*0.6;m.y=10;m.onBattlefield=true;});
 g.dice.twoD6=()=>2;const w0=en.models.reduce((s,m)=>s+m.wounds,0);
 await g.trigger('startOfShooting',0);
 assert.ok(en.battleShocked,'Battle-shock fallado');assert.ok(en.models.reduce((s,m)=>s+Math.max(0,m.wounds),0)<w0,'3 heridas mortales');}
console.log('lote167 ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
