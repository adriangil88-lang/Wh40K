// 16.01: elegibilidad para iniciar una acción y efectos de iniciarla/completarla
const assert=require('assert');const R=require('../roster'),{Game}=require('../index');const db=R.loadDB();
(async()=>{const mk=()=>{const u=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:0}),e=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});
 const g=new Game({units:[u,e],scenario:{areas:[],objectives:[],board:{w:60,h:44},deployment:[]},seed:1,stratagems:[]});g._init=true;g.initDefaults();g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d?d():undefined;
 u.models.forEach((m,i)=>{m.onBattlefield=true;m.x=10+i;m.y=10;});e.models.forEach((m,i)=>{m.onBattlefield=true;m.x=50+i;m.y=30;});u.location='battlefield';e.location='battlefield';g.round=1;g.turn=1;g.active=0;return[g,u,e];};
 const act=()=>({name:'T',limit:0,completes:'endOfTurn',effect:async()=>{}});
 let [g,u]=mk(); assert.strictEqual(await g.startAction(u,act(),0),true,'base elegible');
 assert.strictEqual(g.tf(u).noCharge,true,'no puede declarar carga'); assert.ok(g.tf(u).noShootAction,'no puede disparar');
 assert.strictEqual(await g.startAction(u,act(),0),false,'solo una acción por turno');
 [g,u]=mk(); u.battleShocked=true; assert.strictEqual(await g.startAction(u,act(),0),false,'battle-shocked');
 [g,u]=mk(); g.tf(u).advanced=true; assert.strictEqual(await g.startAction(u,act(),0),false,'tras avanzar');
 [g,u]=mk(); g.tf(u).fellBack=true; assert.strictEqual(await g.startAction(u,act(),0),false,'tras retirarse');
 [g,u]=mk(); u.location='reserves'; assert.strictEqual(await g.startAction(u,act(),0),false,'fuera del campo');
 [g,u]=mk(); u.models.forEach(m=>{m.prof.OC=0;}); assert.strictEqual(await g.startAction(u,act(),0),false,'OC 0');
 [g,u,e]=mk(); e.models.forEach((m,i)=>{m.x=11+i*.1;m.y=11.5;}); assert.strictEqual(await g.startAction(u,act(),0),false,'enzarzada');
 for(const kw of ['AIRCRAFT','FORTIFICATION']){ [g,u]=mk(); u.keywords=[...(u.keywords||[]),kw]; assert.strictEqual(await g.startAction(u,act(),0),false,kw); }
 // completar: se completa al final de turno salvo que se mueva
 [g,u]=mk(); let done=0; const a={name:'T',limit:0,completes:'endOfTurn',effect:async()=>{done++;}}; await g.startAction(u,a,0); await g.trigger('endOfTurn'); assert.strictEqual(done,1,'se completa');
 [g,u]=mk(); done=0; await g.startAction(u,a,0); await g.trigger('unitMoved',u,'normal',0); await g.trigger('endOfTurn'); assert.strictEqual(done,0,'mover impide completar');
 [g,u]=mk(); done=0; await g.startAction(u,a,0); await g.trigger('unitMoved',u,'consolidate',0); await g.trigger('endOfTurn'); assert.strictEqual(done,1,'consolidar no impide');
 [g,u]=mk(); done=0; await g.startAction(u,a,0); u.battleShocked=true; await g.trigger('endOfTurn'); assert.strictEqual(done,0,'FAQ: battle-shock tras iniciar cancela');
 console.log('lote_action16 ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
