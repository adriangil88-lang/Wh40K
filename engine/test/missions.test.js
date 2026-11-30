const assert=require('assert'); const {Game,U}=require('../index'); const M=require('../missions');
(async()=>{
  const sc={areas:[],board:{w:60,h:44},objectives:[
    {id:1,x:5,y:22,role:'home0',controller:0},{id:2,x:55,y:22,role:'home1',controller:null},
    {id:3,x:30,y:22,role:'central',controller:0},{id:4,x:15,y:10,role:'expansion',controller:0},{id:5,x:45,y:34,role:'expansion',controller:1}]};
  const msgs=[]; const g=new Game({units:[],scenario:sc,seed:1,stratagems:[],notify:async m=>msgs.push(m),ask:async(k,p,pl,d)=>d&&d()});
  g.updateObjectives=()=>{}; // control fijado a mano
  M.install(g,'IMMOVABLE OBJECT');
  g.round=1; await g.trigger('startOfTurn',0); await g.trigger('missionEndOfTurn',0);
  assert.strictEqual(g.mission.vp[0],3,'R1: 1 central = 3 PV (cualquier ronda)');
  g.round=2; await g.trigger('missionEndOfCommand',0);
  assert.strictEqual(g.mission.vp[0],3+5*2,'R2-4 Mando: 5 PV por objetivo (central+expansión, sin home)');
  g.round=5; const before=g.mission.vp[0]; await g.trigger('missionEndOfCommand',0); assert.strictEqual(g.mission.vp[0],before,'R5: no puntúa en Mando');
  await g.trigger('missionEndOfTurn',0); assert.strictEqual(g.mission.vp[0],before+3+5*2,'R5 fin de turno: 3 + 5 por objetivo');
  // OR: Meatgrinder, 'more destroyed' y 'opponent home' son alternativas
  const g2=new Game({units:[],scenario:JSON.parse(JSON.stringify(sc)),seed:1,stratagems:[],notify:async()=>{},ask:async(k,p,pl,d)=>d&&d()}); g2.updateObjectives=()=>{};
  M.install(g2,'UNSTOPPABLE FORCE'); g2.round=2; await g2.trigger('startOfTurn',0); await g2.trigger('missionEndOfCommand',0);
  assert.strictEqual(g2.mission.vp[0],4*2,'4 PV por objetivo controlado (central+expansión)');
  assert(!g.mission.manual.size,'Immovable Object totalmente automático');
  // BATTLEFIELD DOMINANCE: acumulativa sin soporte -> manual
  const g3=new Game({units:[],scenario:JSON.parse(JSON.stringify(sc)),seed:1,stratagems:[],notify:async m=>msgs.push(m),ask:async(k,p,pl,d)=>d&&d()}); g3.updateObjectives=()=>{};
  M.install(g3,'BATTLEFIELD DOMINANCE'); g3.round=2; await g3.trigger('missionEndOfCommand',0);
  assert.strictEqual(g3.mission.vp[0],3*3+2*2,'home controlado: 3 PV x3 objetivos + 2 PV x2 (sin home)');
  g3.scenario.objectives.find(o=>o.id===1).controller=null; const v=g3.mission.vp[0]; g3.round=3; await g3.trigger('missionEndOfCommand',0);
  assert.strictEqual(g3.mission.vp[0],v+3*2,'sin home: solo 3 PV x2 objetivos, sin bonus');
  // VITAL LINK: +4 acumulativo solo si hay central entre los controlados (sin home)
  const g4=new Game({units:[],scenario:JSON.parse(JSON.stringify(sc)),seed:1,stratagems:[],notify:async()=>{},ask:async(k,p,pl,d)=>d&&d()}); g4.updateObjectives=()=>{};
  M.install(g4,'VITAL LINK'); g4.round=2; await g4.trigger('missionEndOfCommand',0);
  assert.strictEqual(g4.mission.vp[0],4+4,'4 PV por controlar objetivos + 4 acumulativo (central controlada)');
  console.log('missions tests OK');
})().catch(e=>{console.error(e);process.exit(1)});
(async()=>{
  const P={M:6,T:4,Sv:3,InSv:null,W:2,Ld:6,OC:2};
  const mkU=(owner,x,y)=>U.mkUnit({owner,name:'U'+owner,keywords:['INFANTRY'],models:[U.mkModel({prof:{...P},x,y,r:0.6,keywords:['INFANTRY'],weapons:[]})]});
  const a=mkU(0,30,22), b=mkU(1,50,5);
  const sc={areas:[],board:{w:60,h:44},objectives:[{id:1,x:5,y:22,role:'home0',controller:0},{id:2,x:55,y:22,role:'home1',controller:null},{id:3,x:30,y:22,role:'central',controller:null}]};
  const msgs=[]; const g=new Game({units:[a,b],scenario:sc,seed:3,stratagems:[],notify:async m=>msgs.push(m),ask:async(k,p,pl,d)=>d&&d()});
  g.updateObjectives=()=>{ sc.objectives[2].controller=0; };
  M.install(g,'GATHER INTEL'); g.round=2; g.turn=3; g.active=0; g.phase='shooting';
  const t=M.actionTargets(g,0,a,'GATHER INTEL'); assert.deepStrictEqual(t,[{type:'objective',id:3}],'solo el objetivo no-home en rango');
  assert(await M.startMissionAction(g,0,a,{type:'objective',id:3}),'inicia Extract Intelligence');
  assert(!(await M.startMissionAction(g,0,a,{type:'objective',id:3})),'no puede iniciar otra a la vez');
  sc.objectives[2].controller=0; await g.trigger('endOfTurn',0);
  assert.strictEqual(g.mission.markers.length,1,'al completarse coloca un marcador de operación');
  g.phase='shooting'; g.turn=5; assert.deepStrictEqual(M.actionTargets(g,0,a,'GATHER INTEL'),[],'ya tiene marcador propio en rango: no es objetivo válido');
  console.log('mission actions tests OK');
})().catch(e=>{console.error(e);process.exit(1)});
(async()=>{
  const sc={areas:[{id:'A',poly:[[0,0],[10,0],[10,10],[0,10]],features:[]}],board:{w:60,h:44},objectives:[{id:1,x:5,y:22,role:'home0',controller:0},{id:2,x:55,y:22,role:'home1',controller:null},{id:3,x:30,y:22,role:'central',controller:0,states:{triangulated:0}},{id:4,x:20,y:20,role:'expansion',controller:0,states:{triangulated:0}}]};
  const g=new Game({units:[],scenario:sc,seed:1,stratagems:[],notify:async()=>{},ask:async(k,p,pl,d)=>d&&d()}); g.updateObjectives=()=>{};
  M.install(g,'TRIANGULATION'); g.round=2; g.turn=3; await g.trigger('missionEndOfTurn',0);
  assert.strictEqual(g.mission.vp[0],6,'2 triangulados = 6 PV (las alternativas no se suman)');
  g.mission.vp[0]=0; sc.objectives[3].states.triangulated=null; await g.trigger('missionEndOfTurn',0);
  assert.strictEqual(g.mission.vp[0],3,'1 triangulado = 3 PV');
  console.log('state scoring tests OK');
})().catch(e=>{console.error(e);process.exit(1)});
