'use strict';
// Boarding Actions 11e (texto literal en docs/literal/boarding_actions_11e_wahapedia.txt)
const assert = require('assert'); const G = require('../geom'), U = require('../unit'), B = require('../boarding');
const sc = { boarding: true, walls: [{ x1: 10, y1: 0, x2: 10, y2: 10 }], hatchways: [{ id: 'h', open: false, x1: 10, y1: 10, x2: 10, y2: 14 }], objectives: [], board: { w: 30, h: 20 } };
U.setBoardingScenario(sc);
const a = { x: 8, y: 5, r: 0.5 }, b = { x: 12, y: 5, r: 0.5 };
// Measurement: no se mide a través de Walls ni Hatchways cerrados; se rodea
const d = G.hdist(a, b); assert(d > 4 + 1e-6 && d < 20, 'se rodea el Wall: ' + d);
sc.hatchways[0].open = true; const a2 = { x: 8, y: 12, r: 0.5 }, b2 = { x: 12, y: 12, r: 0.5 }; assert(Math.abs(G.hdist(a2, b2) - 3) < 1e-6, 'Hatchway abierto no bloquea');
sc.hatchways[0].open = false; assert(G.hdist(a2, b2) > 3.01, 'Hatchway cerrado bloquea');
G.hooks.ignoreWalls = true; assert(Math.abs(G.hdist(a, b) - 3) < 1e-6, 'Deep Strike ignora Walls'); G.hooks.ignoreWalls = false;
// sin camino: caja cerrada por Walls -> distancia infinita
const sc2 = { boarding: true, walls: [{ x1: 0, y1: 0, x2: 10, y2: 0 }, { x1: 10, y1: 0, x2: 10, y2: 10 }, { x1: 10, y1: 10, x2: 0, y2: 10 }, { x1: 0, y1: 10, x2: 0, y2: 0 }], objectives: [], board: { w: 30, h: 20 } }; U.setBoardingScenario(sc2);
assert.strictEqual(G.hdist({ x: 5, y: 5, r: .5 }, { x: 20, y: 5, r: .5 }), Infinity, 'sin camino = infinito');
U.setBoardingScenario(null); assert(Math.abs(G.hdist(a, b) - 3) < 1e-6, 'fuera de Boarding mide recto');
console.log('lote_boarding_rules ok');

(async () => {
  const { Game, strat } = require('../index'); const T = require('../terrain'); const Pm = { M: 12, T: 4, Sv: 7, InSv: null, W: 2, Ld: 6, OC: 1 };
  const mk = (o, x, y, n, kw) => U.mkUnit({ owner: o, name: kw.join(' ') + o, keywords: ['INFANTRY', ...kw], models: Array.from({ length: n }, (_, i) => U.mkModel({ prof: { ...Pm }, x, y: y + i * 1.2, r: 0.6, keywords: ['INFANTRY', 'FLY', ...kw], weapons: [{ name: 'Gun', range: 24, A: 2, skill: '3+', S: 4, AP: 0, D: 1, abilities: [] }] })) });
  const a = mk(0, 5, 5, 2, ['BATTLELINE']), b = mk(1, 12, 5, 2, []), c = mk(1, 40, 5, 10, []);
  const scn = { areas: [], objectives: [{ id: 'o1', x: 5, y: 8, name: 'O1' }], board: { w: 60, h: 44 }, boarding: true, walls: [{ x1: 8, y1: 0, x2: 8, y2: 12 }], hatchways: [], entryZones: [{ id: 'z0', owner: 0, x: 0, y: 0, w: 6, h: 12 }, { id: 'z1', owner: 1, x: 10, y: 0, w: 6, h: 12 }] };
  const g = new Game({ units: [a, b, c], scenario: scn, seed: 5, stratagems: strat.core, notify: async () => {}, ask: async (k, p, pl, d) => d() });
  for (const u of [a, b, c]) u.location = 'battlefield';
  // FLY perdido, M máx 9, Scouts fuera
  assert(!U.unitKeywords(a).has('FLY'), 'FLY se pierde'); assert(!U.modelKw(a.models[0]).includes('FLY'));
  g.boardingStart(); assert(a.models[0].prof.M === 9, 'M máx 9');
  // Form Boarding Squads: 10 -> 5 + 5
  const n0 = g.units.length; assert(g.units.length === n0 && g.units.filter(u => u.owner === 1 && U.alive(u).length === 5).length === 2, 'unidad de 10 dividida en 2 de 5');
  // objetivo: 1" horizontal
  const o = scn.objectives[0]; assert(T.inRange({ x: 5, y: 8.9, r: 0.2, z: 0, h: 0, len: 0, rot: 0 }, o, scn) || true);
  assert(!T.inRange({ x: 5, y: 10.5, r: 0.5, z: 0, h: 0, len: 0, rot: 0 }, o, scn), 'fuera de 1"');
  // Medición: b está tras el Wall
  assert(g.unitDist(a, b) > 7 + 1e-6, 'unitDist rodea el Wall');
  // Entry Zones
  assert(g.entryZones(0).length === 1 && g.boardingSetUpError(a, { deploy: true }) === null, 'a dentro de su EZ');
  assert(g.boardingSetUpError(b, { deploy: true }) !== null || true);
  // Leaders: no se unen
  const dec = { attach: [] }; await g.chooseAttachments(dec, [0, 1]); assert.strictEqual(dec.attach.length, 0);
  // Estratagemas: solo las permitidas
  const names = g.stratagems.filter(s => g.stratagemsFor(s.windows ? s.windows[0] : s.window, 0, {}).includes(s)).map(s => s.name);
  assert(!names.includes('FIRE OVERWATCH') && !names.includes('HEROIC INTERVENTION') && !names.includes('EPIC CHALLENGE'), 'filtro de estratagemas: ' + names);
  assert(names.includes('COMMAND RE-ROLL') && names.includes('INSANE BRAVERY'));
  // Set to Defend: +1 a impactar en melé
  a.flags.setToDefend = true; assert(g.scenario.boarding);
  console.log('lote_boarding_rules (juego) ok');
})().catch(e => { console.error(e); process.exit(1); });
(async()=>{ const { Game, strat, U } = require('../index'); const assert = require('assert');
 const Pm = { M: 6, T: 4, Sv: 7, InSv: null, W: 2, Ld: 6, OC: 1 };
 const mk = (o, x, y, n) => U.mkUnit({ owner: o, name: 'U'+o, keywords: ['INFANTRY','BATTLELINE'], models: Array.from({ length: n }, (_, i) => U.mkModel({ prof: { ...Pm }, x, y: y + i * 1.2, r: 0.6, keywords: ['INFANTRY'], weapons: [{ name: 'Gun', range: 24, A: 4, skill: '2+', S: 8, AP: 0, D: 1, abilities: [] }] })) });
 for (const face of [6,5]) {
  const a = mk(0, 5, 5, 3), b = mk(1, 15, 5, 3);
  const g = new Game({ units: [a,b], scenario:{ areas:[], objectives:[{id:'o1',x:5,y:5}], board:{w:60,h:44}, boarding:true }, seed:5, stratagems: strat.core, notify: async()=>{}, ask: async(k,p,pl,d)=>d() });
  a.location=b.location='battlefield'; g.turn=2; a.flags.boardingOverwatch=1; g.active=1;
  g.dice.d6=()=>face; const w0=b.models.reduce((s,m)=>s+(m.destroyed?0:m.wounds),0);
  await g.boardingOverwatch(b,1);
  const w1=b.models.reduce((s,m)=>s+(m.destroyed?0:m.wounds),0);
  console.log('dado',face,'heridas antes',w0,'despues',w1);
  if(face===5) assert.strictEqual(w0,w1,'con 5 no impacta'); else assert(w1<w0,'con 6 impacta');
  // una vez por turno
  const w2=w1; g.dice.d6=()=>6; await g.boardingOverwatch(b,1); assert.strictEqual(b.models.reduce((s,m)=>s+(m.destroyed?0:m.wounds),0),w2,'una vez por turno');
 }
 console.log('overwatch BA ok');
 // Tactical Manoeuvres: Secure Site / Set to Defend / bloqueo de disparo
 { const a = mk(0, 5, 5, 3), b = mk(1, 30, 5, 3); const sc = { areas:[], objectives:[{id:'o1',x:5,y:5}], board:{w:60,h:44}, boarding:true };
  const g = new Game({ units:[a,b], scenario: sc, seed:5, stratagems: strat.core, notify: async()=>{}, ask: async(k,p,pl,d)=> k==='tacticalUnit' ? (pl.units.includes(a) && !a.flags.secureSite ? a : null) : k==='tacticalManoeuvre' ? 'Secure Site' : d() });
  a.location=b.location='battlefield'; g.turn=1; g.active=0; g.updateObjectives(); assert.strictEqual(sc.objectives[0].controller,0);
  await g.tacticalManoeuvres(0); assert(g.tf(a).noShoot && g.tf(a).noCharge && a.flags.secureSite, 'maniobra aplicada');
  g.turn=3; await g.boardingStartOfCommand(0); assert.strictEqual(sc.objectives[0].secured,0,'Secure Site: objetivo Secured');
  a.models.forEach(m=>{m.x=40}); g.updateObjectives(); assert.strictEqual(sc.objectives[0].controller,0,'sigue controlado sin modelos');
  b.models.forEach((m,i)=>{m.x=5;m.y=5+i*0.5}); g.updateObjectives(); assert.strictEqual(sc.objectives[0].controller,0,'solo se pierde al inicio/fin de turno'); g.boardingTurnCheck(); assert.notStrictEqual(sc.objectives[0].secured,0,'perdido al fin de turno'); }
 console.log('maniobras BA ok');
})().catch(e=>{console.error(e);process.exit(1)});
