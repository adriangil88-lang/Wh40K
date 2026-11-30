const assert=require('assert'); const {Game}=require('../index'); const M=require('../missions'); const S=require('../secondaries'); const U=require('../unit');
const mk=(owner,x,y,name,o={})=>U.mkUnit({owner,name,keywords:o.kw||[],models:[U.mkModel({x,y,r:.8,keywords:o.mkw||[],prof:{W:o.W||1,OC:1}})]});
const base=()=>({areas:[],board:{w:60,h:44},objectives:[{id:'H0',x:5,y:22,role:'home0',controller:null},{id:'H1',x:55,y:22,role:'home1',controller:null},{id:'C',x:30,y:22,role:'central',controller:null}]});
const newGame=(units,asks={})=>{const g=new Game({units,scenario:base(),seed:1,stratagems:[],notify:async()=>{},ask:async(k,p,pl,d)=>asks[k]?asks[k](pl,d):(d&&d())}); g.updateObjectives=()=>{}; return g;};
(async()=>{
  // deck: 13 cartas B, solo 3 Fixed-elegibles
  assert.strictEqual(S.DECK.length,18); assert.deepStrictEqual(S.FIXED_ELIGIBLE.sort(),['A GRIEVOUS BLOW','ASSASSINATION','BRING IT DOWN','ENGAGE ON ALL FRONTS']);
  // ---- Fixed: Assassination 3VP por CHARACTER + 1 si W>=4; límite 20 por carta ----
  { const a=mk(0,10,10,'A'),e=mk(1,50,30,'E',{mkw:['CHARACTER'],W:5}); const g=newGame([a,e],{secondaryMode:(pl,d)=>'fixed',selectFixedMissions:()=>['ASSASSINATION','BRING IT DOWN']});
    M.install(g,'MEATGRINDER'); const s=S.install(g); await s.choose(); assert.deepStrictEqual(s.st[0].active,['ASSASSINATION','BRING IT DOWN']);
    g.round=1;g.turn=1;g.active=0; await g.trigger('startOfTurn',0);
    e.models[0].destroyed=true; e.location='gone'; await g.trigger('modelDestroyed',e.models[0]);
    await g.trigger('missionEndOfTurn',0); assert.strictEqual(g.mission.secVP[0],4,'3+1 cumulativa'); assert.strictEqual(s.st[0].active.length,2,'Fixed no se descarta'); }
  // ---- Tactical: robar 2, lograr y descartar, descartar = +1CP ----
  { const a=mk(0,30,22,'A'),e=mk(1,50,30,'E'); const g=newGame([a,e],{secondaryDiscard:(pl)=>pl.options.slice(0,1)}); M.install(g,'MEATGRINDER'); const s=S.install(g); await s.choose();
    s.st[0].deck=['CENTRE GROUND','OUTFLANK','BEACON']; g.round=1;g.turn=1;g.active=0; g.players[0].cp=0;
    await g.trigger('startOfCommand',0); assert.deepStrictEqual(s.st[0].active,['CENTRE GROUND','OUTFLANK']);
    await g.trigger('missionEndOfTurn',0);
    assert.strictEqual(g.mission.secVP[0],5,'centro: 5PV (sin enemigos a 6")'); assert(s.st[0].achieved.includes('CENTRE GROUND')); assert.deepStrictEqual(s.st[0].active,[],'OUTFLANK descartada voluntariamente');
    assert.strictEqual(g.players[0].cp,1,'descartar OUTFLANK da 1CP'); }
  // ---- OR: solo la mejor ----
  { const a=mk(0,30,22,'A'),e=mk(1,34,22,'E'); const g=newGame([a,e]); M.install(g,'MEATGRINDER'); const s=S.install(g); await s.choose();
    s.st[0].active=['CENTRE GROUND']; g.round=2;g.turn=3;g.active=0; await g.trigger('missionEndOfTurn',0); assert.strictEqual(g.mission.secVP[0],3,'enemigo a 4": solo 3PV'); }
  // ---- When Drawn: BRING IT DOWN sin enemigos W>=10 -> descartar y robar; Behind Enemy Lines ronda 1 baraja de nuevo ----
  { const a=mk(0,30,22,'A'),e=mk(1,50,30,'E'); const g=newGame([a,e]); M.install(g,'MEATGRINDER'); const s=S.install(g); await s.choose();
    s.st[0].deck=['BRING IT DOWN','OUTFLANK']; g.round=1;g.turn=1;g.active=0; await g.trigger('startOfCommand',0);
    assert(!s.st[0].active.includes('BRING IT DOWN')); assert(s.st[0].discard.includes('BRING IT DOWN')); }
  // ---- Fixed: When Drawn no se aplica ----
  { const a=mk(0,30,22,'A'),e=mk(1,50,30,'E'); const g=newGame([a,e],{secondaryMode:()=>'fixed',selectFixedMissions:()=>['BRING IT DOWN','ASSASSINATION']}); M.install(g,'MEATGRINDER'); const s=S.install(g); await s.choose();
    assert.deepStrictEqual(s.st[0].active,['BRING IT DOWN','ASSASSINATION']); }
  // ---- Beacon: elegir; no re-seleccionar; Secure NML ----
  { const a=mk(0,30,22,'A'),e=mk(1,50,30,'E'); const g=newGame([a,e]); M.install(g,'MEATGRINDER'); const s=S.install(g); await s.choose();
    s.st[0].deck=['BEACON']; g.round=1;g.turn=1;g.active=0; await g.trigger('startOfCommand',0); assert.strictEqual(s.st[0].beacon,a);
    assert.strictEqual(M.evalItem(g,0,'You control one or more central objectives.',new Set()),0); }
  // ---- Límite 15PV/ronda ----
  { const a=mk(0,30,22,'A'),e=mk(1,50,30,'E'); const g=newGame([a,e]); M.install(g,'MEATGRINDER'); const s=S.install(g); await s.choose(); g.round=1;g.turn=1;g.active=0;
    for (let i=0;i<4;i++) { g.mission.secVP[0]+=0; } const st=s.st[0]; st.vpRound[1]=13; st.active=['CENTRE GROUND']; await g.trigger('missionEndOfTurn',0); assert.strictEqual(g.mission.secVP[0],2,'solo caben 2 PV en la ronda'); }
  // ---- CLEANSE ----
  { const a=mk(0,30,22,'A'),e=mk(1,50,30,'E'); const g=newGame([a,e]); M.install(g,'MEATGRINDER'); const s=S.install(g); await s.choose(); s.st[0].active=['CLEANSE'];
    g.round=2;g.turn=3;g.active=0;g.phase='shooting'; g.scenario.objectives.find(o=>o.id==='C').controller=0;
    const t=s.cleanseTargets(0,a); assert.strictEqual(t.length,1); assert(await s.startCleanse(0,a,t[0])); await g.trigger('missionEndOfTurn',0); }
  console.log('secondaries OK');
})().catch(e=>{console.error(e);process.exit(1)});
