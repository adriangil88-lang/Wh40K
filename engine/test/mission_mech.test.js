const assert=require('assert'); const {Game}=require('../index'); const M=require('../missions'); const U=require('../unit');
const mk=(owner,x,y,name)=>U.mkUnit({owner,name,models:[U.mkModel({x,y,r:.8,prof:{W:1,OC:1}})]});
const base=()=>({areas:[],board:{w:60,h:44},objectives:[{id:'H0',x:5,y:22,role:'home0',controller:null},{id:'H1',x:55,y:22,role:'home1',controller:null},{id:'C',x:30,y:22,role:'central',controller:null},{id:'E',x:15,y:10,role:'expansion',controller:null}]});
const newGame=(units,sc,asks={})=>new Game({units,scenario:sc,seed:1,stratagems:[],notify:async()=>{},ask:async(k,p,pl,d)=>asks[k]?asks[k](pl,d):(d&&d())});
(async()=>{
  // ---- CONSECRATE ----
  { const a=mk(0,30,22,'A'),e=mk(1,32,22,'E'); const g=newGame([a,e],base()); g.updateObjectives=()=>{}; M.install(g,'CONSECRATE');
    e.lastAttackerUnit=a; e.models.forEach(m=>m.destroyed=true); e.location='gone'; await g.trigger('unitDestroyed',e);
    assert(g.mission.consecration.has(a)); g.round=2; g.turn=2; g.active=0;
    await g.trigger('missionEndOfTurn',0);
    const C=g.scenario.objectives.find(o=>o.id==='C'); assert.strictEqual(C.states.consecrated,0,'central consagrada');
    assert(!g.mission.consecration.has(a),'ya no es unidad de consagración');
    assert.strictEqual(M.evalItem(g,0,'One or two objectives are consecrated.',new Set()),1);
    assert.strictEqual(M.evalItem(g,0,"Your opponent's home objective is consecrated.",new Set()),0); }
  // ---- PUNISHMENT ----
  { const a=mk(0,5,5,'A'),e1=mk(1,30,22,'E1'),e2=mk(1,50,40,'E2'); const g=newGame([a,e1,e2],base()); g.updateObjectives=()=>{}; M.install(g,'PUNISHMENT');
    g.round=1;g.turn=1; await g.trigger('startOfTurn',0);
    assert.deepStrictEqual(g.mission.condemned[0].map(u=>u.name),['E1'],'solo E1 está a alcance de objetivo');
    e1.models.forEach(m=>m.destroyed=true); e1.location='gone';
    assert.strictEqual(M.evalItem(g,0,'One or more condemned enemy units left the battlefield this turn.',new Set()),1); }
  // ---- SURVEIL THE FOE ----
  { const a=mk(0,30,22,'A'),e=mk(1,40,22,'E'); const g=newGame([a,e],base()); g.updateObjectives=()=>{}; M.install(g,'SURVEIL THE FOE');
    g.round=2;g.turn=2;g.phase='shooting';g.active=0;
    const t=M.actionTargets(g,0,a,'SURVEIL THE FOE'); assert.strictEqual(t.length,1,'enemigo a 10" y visible');
    assert(await M.startMissionAction(g,0,a,t[0])); assert(g.mission.surveilled.length===1);
    assert.strictEqual(M.actionTargets(g,0,a,'SURVEIL THE FOE').length,0,'ya surveilled este turno');
    assert.strictEqual(M.evalItem(g,0,'One or more enemy units were surveilled this turn (see reverse), unless each of those units is within range of one or more objectives that have one or more operation markers within range of them.',new Set()),1);
    g.mission.markers.push({owner:1,objId:'C',areaId:null});
    assert.strictEqual(M.evalItem(g,0,"None of your opponent's operation markers are on the battlefield.",new Set()),0);
    await g.trigger('unitMoved',a,'normal'); assert.strictEqual(g.mission.markers.length,0,'movimiento junto al objetivo retira marcadores rivales'); }
  console.log('mission mechanics OK');
})().catch(e=>{console.error(e);process.exit(1)});
(async()=>{
  const L=require('../layouts');
  // DETERMINED ACQUISITION: +3 acumulativo por objetivo controlado dentro del territorio rival (layout p09)
  const sc={areas:[],board:{w:60,h:44},objectives:L.objectivesOf('p09_A').map(o=>Object.assign({controller:null},o))};
  const g=newGame([],sc); L.attach(g,'p09_A',0); g.updateObjectives=()=>{}; M.install(g,'DETERMINED ACQUISITION');
  const H1=sc.objectives.find(o=>o.role==='home1'), H0=sc.objectives.find(o=>o.role==='home0'); H0.controller=0; H1.controller=0;
  g.round=2; await g.trigger('missionEndOfCommand',0);
  // 2 objetivos controlados x3 = 6, +3 por el hogar rival (en su territorio) = 9
  assert.strictEqual(g.mission.vp[0],9,'3x2 + 3x1');
  // RECONNAISSANCE SWEEP: 3 unidades enteras en 3 cuartos y fuera de 6" del centro
  const g2=newGame([mk(0,10,10,'a'),mk(0,50,10,'b'),mk(0,10,35,'c')],base()); M.install(g2,'RECONNAISSANCE SWEEP');
  const T3='Three or more friendly units are wholly within three different table quarters and not within 6" of the centre of the battlefield.';
  assert.strictEqual(M.evalItem(g2,0,T3,new Set()),1);
  const g3=newGame([mk(0,10,10,'a'),mk(0,12,12,'b'),mk(0,10,35,'c')],base()); M.install(g3,'RECONNAISSANCE SWEEP'); assert.strictEqual(M.evalItem(g3,0,T3,new Set()),0);
  console.log('mission mechanics 2 OK');
})().catch(e=>{console.error(e);process.exit(1)});
