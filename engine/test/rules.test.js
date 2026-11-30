const assert=require('assert'); const {Game,strat,U,Dice,A,T}=require('../index'); const G=require('../geom');
const P={M:6,T:4,Sv:3,InSv:null,W:2,Ld:6,OC:2};
const mkU=(o,x,y,n,kw=['INFANTRY'],prof={})=>U.mkUnit({owner:o,name:'U'+o+'@'+x,keywords:kw,models:Array.from({length:n},(_,i)=>U.mkModel({prof:{...P,...prof},x:x,y:y+i*1.2,r:0.6,keywords:kw,weapons:[]}))});
const mkG=(units,ask,extra={})=>{const msgs=[];const g=new Game({units,scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:5,stratagems:strat.core,notify:async m=>msgs.push(m),ask:ask||(async(k,p,pl,d)=>d()),...extra});g.msgs=msgs;g.round=1;g.turn=1;g.active=0;g.phase='movement';return g;};
(async()=>{
  // --- 09.05 Normal move: distancia máxima = M; no terminar enganchado
  let a=mkU(0,5,10,2),b=mkU(1,30,10,2); let g=mkG([a,b]);
  let r=require('../moves').tryMove(g,a,{models:a.models.map(m=>({id:m.id,path:[[m.x+7,m.y]]}))},{maxFor:()=>6}); assert(!r.ok,'7" > M6 debe fallar');
  r=require('../moves').tryMove(g,a,{models:a.models.map(m=>({id:m.id,path:[[m.x+6,m.y]]}))},{maxFor:()=>6}); assert(r.ok,'6" ok');
  // --- 03.01: no atravesar enemigos
  a=mkU(0,5,10,1);b=mkU(1,8,10,1); g=mkG([a,b]); r=require('../moves').tryMove(g,a,{models:[{id:a.models[0].id,path:[[12,10]]}]},{maxFor:()=>10}); assert(!r.ok&&/atraviesa/.test(r.errors.join()));
  // MONSTER/VEHICLE sí pueden atravesar enemigos no M/V (17.01)
  a=mkU(0,5,10,1,['VEHICLE']);b=mkU(1,8,10,1); g=mkG([a,b]); r=require('../moves').tryMove(g,a,{models:[{id:a.models[0].id,path:[[12,10]]}]},{maxFor:()=>10,passMVEnemies:true}); assert(r.ok,r.errors);
  // --- 03.03 coherencia obligatoria tras mover
  a=mkU(0,5,10,2); g=mkG([a]); r=require('../moves').tryMove(g,a,{models:[{id:a.models[0].id,path:[[5,30]]}]},{maxFor:()=>40}); assert(!r.ok&&/coherencia/.test(r.errors.join()));
  // --- 08.03 battle-shock: a media fuerza tira; unidad ya en shock que supera deja de estarlo
  a=mkU(0,5,10,4,['INFANTRY'],{Ld:2}); a.models.slice(0,2).forEach(m=>m.destroyed=true); a.startingStrength=4; b=mkU(1,40,10,1,['INFANTRY'],{Ld:12}); b.battleShocked=true;
  g=mkG([a,b]); g.phase='command'; await g.phase_command(0); assert(!a.battleShocked,'Ld2: 2D6>=2 siempre supera'); await g.phase_command(1); assert(b.battleShocked,'Ld12 falla salvo doble 6 (seed)') ; 
  // --- Insane Bravery (una vez por batalla, auto-éxito)
  a=mkU(0,5,10,4,['INFANTRY'],{Ld:13}); a.models.slice(0,2).forEach(m=>m.destroyed=true); a.startingStrength=4; g=mkG([a],async(k,p,pl,d)=>k==='useStratagem'?{name:'INSANE BRAVERY',target:pl.options[0].targets[0]}:d()); g.phase='command'; await g.phase_command(0); assert(!a.battleShocked&&g.players[0].cp===0,'CP: +1 -1');
  // --- 06.03 hazard
  // --- 09.07 desperate escape: peligro por modelo + battle-shock después
  a=mkU(0,12,10,2,['INFANTRY'],{Ld:13}); b=mkU(1,13.5,10,1); g=mkG([a,b],async(k,p,pl,d)=>{ if(k==='moveUnit') return {models:a.models.map(m=>({id:m.id,path:[[m.x-5,m.y]]}))}; if(k==='fallbackMode')return 'desperate'; return d();});
  g.dice.force(1,6,6,6); // peligro: 1 falla (mortal) ; ... battle-shock 2D6=12 <13 falla
  await g.moveFallback(a,0); assert(a.battleShocked,'tras escape desesperado y fallar battle-shock'); assert(g.tf(a).fellBack);
  // --- 11.02 carga: resultado 2 nunca basta
  // --- 12.04 Fights First
  a=mkU(0,5,10,1);b=mkU(1,6.2,10,1); g=mkG([a,b]); g.tf(a).charged=true; g.tf(a).fightsFirstTurn=1; assert(g.fightFirst(a)&&!g.fightFirst(b));
  // --- 14 objetivos
  const o={id:1,x:5,y:5}; const u1=mkU(0,5,5,3),u2=mkU(1,6,5,2,['INFANTRY'],{OC:3}); g=mkG([u1,u2]); g.scenario.objectives=[o]; g.updateObjectives(); assert.strictEqual(o.controller,null,'6 vs 6 empate: nadie controla'); u2.models.pop(); g.updateObjectives(); assert.strictEqual(o.controller,0,'6 vs 3'); o.secured=0; u1.models.forEach(m=>m.onBattlefield=false); u2.models.forEach(m=>m.onBattlefield=false); g.updateObjectives(); assert.strictEqual(o.controller,0,'asegurado persiste sin unidades');
  // --- 13.08 cobertura: infantería en área de terreno => BS peor en 1
  { const att=mkU(0,5,10,1),tg=mkU(1,20,10,1); att.models[0].weapons=[{name:'x',range:24,A:1,skill:3,S:4,AP:0,D:1,abilities:[]}]; const sc={areas:[{id:'A',poly:[[18,8],[22,8],[22,13],[18,13]],features:[{id:'f',category:'light',poly:[[18,8],[22,8],[22,13],[18,13]],height:1}]}],objectives:[]};
    const gg=mkG([att,tg]); gg.scenario=sc; const it={model:att.models[0],weapon:att.models[0].weapons[0],targets:[{unit:tg}]}; const pr=await gg.attackParams(att,it,tg,{kind:'normal'},gg.env()); assert.strictEqual(pr.atk.skill,4,'BS3+ -> 4+ con cobertura'); }
  // --- 24.30 RAPID FIRE a media distancia, 24.05 BLAST por cada 5 modelos
  { const att=mkU(0,5,10,1),tg=mkU(1,12,10,10); const w={name:'rf',range:24,A:1,skill:3,S:4,AP:0,D:1,abilities:['RAPID FIRE 2','BLAST']}; att.models[0].weapons=[w]; const gg=mkG([att,tg]); const it={model:att.models[0],weapon:w,targets:[{unit:tg}],startCount:new Map([[tg,10]])}; const pr=await gg.attackParams(att,it,tg,{kind:'normal'},gg.env()); assert.strictEqual(await gg.attackCount(it,pr,tg),1+2+2,'A1 + RF2 + BLAST (10/5=2)'); }
  // --- 24.25 MELTA: D+X a media distancia
  { const att=mkU(0,5,10,1),tg=mkU(1,9,10,1); const w={name:'m',range:24,A:1,skill:3,S:9,AP:-4,D:6,abilities:['MELTA 2']}; att.models[0].weapons=[w]; const gg=mkG([att,tg]); const pr=await gg.attackParams(att,{model:att.models[0],weapon:w},tg,{kind:'normal'},gg.env()); assert.strictEqual(pr.atk.D,8); }
  // --- 24.03 ANTI: solo si el objetivo tiene la palabra clave
  { const att=mkU(0,5,10,1),tg=mkU(1,9,10,1,['VEHICLE']); const w={name:'a',range:24,A:1,skill:3,S:4,AP:0,D:1,abilities:['ANTI-VEHICLE 4+','ANTI-PSYKER 2+']}; att.models[0].weapons=[w]; const gg=mkG([att,tg]); const pr=await gg.attackParams(att,{model:att.models[0],weapon:w},tg,{kind:'normal'},gg.env()); assert.strictEqual(pr.atk.critWound,4); }
  // --- 18 TRANSPORT destruido: desembarco de emergencia (peligro) + battle-shock
  { const tr=mkU(0,10,10,1,['VEHICLE','TRANSPORT'],{W:3}); tr.capacity={n:6}; const pax=mkU(0,0,0,2); const gg=mkG([tr,pax],async(k,p,pl,d)=>{ if(k==='setUpUnit') return {models:pax.models.map((m,i)=>({id:m.id,x:12+i*1.3,y:10}))}; return d();}); pax.location='embarked'; pax.embarkedIn=tr; tr.embarked=[pax]; pax.models.forEach(m=>m.onBattlefield=false);
    gg.dice.force(6,6); // sin fallos de peligro
    tr.models[0].destroyed=true; gg.destroyedNow=[{m:tr.models[0],byAttack:true}]; await gg.flushDestroyed(); assert.strictEqual(pax.location,'battlefield'); assert(pax.battleShocked,'tras desembarco de emergencia battle-shocked'); assert(U.alive(pax).length===2); }
  // --- 24.08 DEADLY DEMISE
  { const v=mkU(0,10,10,1,['VEHICLE'],{W:1}); v.models[0].mods.deadlyDemise=3; const n=mkU(1,12,10,2); const gg=mkG([v,n]); gg.dice.force(6); v.models[0].destroyed=true; gg.destroyedNow=[{m:v.models[0],byAttack:true}]; await gg.flushDestroyed(); assert(n.models.reduce((s,m)=>s+m.wounds,0)<=1,'3 mortales: W2+W2 => 3 heridas perdidas'); }
  // --- 20.04 ingress: >8" de enemigos, borde del campo
  { const r=mkU(0,0,0,1); r.location='reserves'; r.models.forEach(m=>m.onBattlefield=false); const e=mkU(1,30,22,1); const gg=mkG([r,e],async(k,p,pl,d)=>k==='setUpUnit'?{models:[{id:r.models[0].id,x:30,y:1}]}:d()); gg.round=2; await gg.ingressMove(r,0); assert.strictEqual(r.location,'battlefield'); const r2=mkU(0,0,0,1); r2.location='reserves'; const gg2=mkG([r2,e],async(k,p,pl,d)=>k==='setUpUnit'?{models:[{id:r2.models[0].id,x:30,y:18}]}:d()); gg2.round=2; const ok=await gg2.ingressMove(r2,0); assert(!ok,'a menos de 8" de enemigo no vale'); }
  console.log('rules tests OK');
})().catch(e=>{console.error(e);process.exit(1)});
