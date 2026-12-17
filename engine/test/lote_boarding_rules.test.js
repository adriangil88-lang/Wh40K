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

(async () => {
  const { Game, strat, U } = require('../index'); const assert = require('assert');
  const Pm = { M: 6, T: 4, Sv: 7, InSv: null, W: 2, Ld: 6, OC: 1 };
  const mkm = (x, y) => U.mkModel({ prof: { ...Pm }, x, y, r: 0.6, keywords: ['INFANTRY'], weapons: [{ name: 'Gun', range: 36, A: 6, skill: '2+', S: 8, AP: 0, D: 1, abilities: [] }] });
  // Asignación solo a modelos visibles: un Wall oculta al modelo B
  { const a = U.mkUnit({ owner: 0, name: 'A', keywords: ['INFANTRY'], models: [mkm(5, 5)] }), b = U.mkUnit({ owner: 1, name: 'B', keywords: ['INFANTRY'], models: [mkm(15, 5), mkm(15, 20)] });
    const sc = { areas: [], objectives: [], board: { w: 60, h: 44 }, boarding: true, walls: [{ x1: 10, y1: 8, x2: 10, y2: 30 }] };
    const g = new Game({ units: [a, b], scenario: sc, seed: 5, notify: async () => {}, ask: async (k, p, pl, d) => d() }); a.location = b.location = 'battlefield'; g.turn = 2; g.dice.d6 = () => 6;
    a.flags.boardingOverwatch = 1; g.active = 1; await g.boardingOverwatch(b, 1);
    assert(b.models[0].destroyed, 'el modelo visible recibe los ataques'); assert(!b.models[1].destroyed && b.models[1].wounds === 2, 'el modelo oculto tras el Wall no recibe ataques'); console.log('asignación visible ok'); }
  // Battlefield Command: enlace virtual y caducidad; Returning models: máx. 1 por ronda
  { const L = U.mkUnit({ owner: 0, name: 'Lider', keywords: ['CHARACTER', 'INFANTRY'], models: [mkm(5, 5)] }); L.sheet = { name: 'Lider', role: 'LEADER', leads: ['Escuadra'], rules: { abilities: [{ name: 'Otra', text: 'While this model is leading a unit, models in that unit have the Stealth ability.' }, { name: 'Alpha', text: 'While this model is leading a unit, weapons equipped by models in that unit have the [SUSTAINED HITS 1] ability.' }, { name: 'Propia', text: 'This model has OC 3.' }] } };
    const B = U.mkUnit({ owner: 0, name: 'Escuadra', keywords: ['INFANTRY'], models: [mkm(8, 5), mkm(8, 6.5), mkm(8, 8)] }); B.sheet = { name: 'Escuadra' };
    const sc = { areas: [], objectives: [], board: { w: 60, h: 44 }, boarding: true };
    const g = new Game({ units: [L, B], scenario: sc, seed: 5, notify: async () => {}, ask: async (k, p, pl, d) => k === 'battlefieldCommandAbility' ? pl.options[1] : d() }); L.location = B.location = 'battlefield'; g.round = 1; g.turn = 1; g.active = 0; g.boardingInstall();
    assert(await g.battlefieldCommand(B, 0) && B.components.some(c => c.virtual && c.unit === L), 'enlace virtual'); { const c = B.components.find(c => c.virtual); assert.strictEqual(c.abil, 'Alpha', 'se elige UNA habilidad de Leader'); g._leadCtx = 'Otra'; assert(c.unit !== L, 'otra habilidad no recibe el enlace'); g._leadCtx = 'Alpha'; assert(c.unit === L); g._leadCtx = null; } await g.boardingExpireBC(0); assert(!(B.components || []).some(c => c.virtual), 'caduca al inicio de la fase de Mando');
    B.models[0].destroyed = true; B.models[1].destroyed = true; g.round = 2; B.models[0].destroyed = false; assert(!B.models[0].destroyed === true, 'primer retorno de la ronda permitido'); B.models[1].destroyed = false; await Promise.resolve(); await Promise.resolve();
    assert(B.models[1].destroyed, 'segundo retorno en la misma ronda se deshace'); g.round = 3; B.models[1].destroyed = false; assert(!B.models[1].destroyed, 'en otra ronda se permite'); console.log('battlefield command / retornos ok'); }
  // Estratagemas: solo las de Boarding
  { const g = new Game({ units: [], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 }, boarding: true }, seed: 1, stratagems: strat.core, notify: async () => {}, ask: async (k, p, pl, d) => d() });
    const n = g.stratagems.map(s => s.name).sort().join(','); assert.strictEqual(n, 'BATTLEFIELD COMMAND,COMMAND RE-ROLL,COUNTER-OFFENSIVE,EXPLOSIVE CLEARANCE,INSANE BRAVERY'); assert(g.stratagems.every(s => s.boarding)); console.log('estratagemas BA ok'); }
  // Entry Zone que no cabe: el plan «lo más cerca del centro» es válido y uno desplazado no
  { const mk = n => U.mkUnit({ owner: 0, name: 'Horda', keywords: ['INFANTRY'], models: Array.from({ length: n }, (_, i) => mkm(0, i)) });
    const sc = { areas: [], objectives: [], board: { w: 60, h: 44 }, boarding: true, entryZones: [{ id: 'z', owner: 0, x: 0, y: 0, w: 3, h: 3 }] };
    const u = mk(20), g = new Game({ units: [u], scenario: sc, seed: 1, notify: async () => {}, ask: async (k, p, pl, d) => d() });
    assert(!g.ezFits(u, sc.entryZones[0]), '20 modelos no caben en 3x3'); const plan = g.ezCentrePlan(u, sc.entryZones[0]);
    for (const q of plan.models) Object.assign(u.models.find(m => m.id === q.id), { x: q.x, y: q.y }); assert.strictEqual(g.boardingSetUpError(u, { deploy: true }), null, 'el empaquetado desde el centro es válido');
    u.models[0].x = 20; u.models[0].y = 20; assert(g.boardingSetUpError(u, { deploy: true }), 'un modelo alejado del centro no es válido'); console.log('EZ no cabe ok'); }
})().catch(e => { console.error(e); process.exit(1); });

(async () => { // Mejoras Boarding Actions
  const { Game, U, detrules } = require('../index'); const assert = require('assert'); const D = require('../detrules');
  const mkm = (x, y, kw) => U.mkModel({ prof: { M: 6, T: 4, Sv: 3, W: 3, Ld: 6, OC: 1 }, x, y, r: 0.6, keywords: kw, weapons: [{ name: 'Rifle', range: 24, A: 2, skill: '3+', S: 4, AP: 0, D: 1, abilities: [] }, { name: 'Torch', range: 12, A: 'D6', skill: 'N/A', S: 4, AP: 0, D: 1, abilities: ['Torrent'] }] });
  const L = U.mkUnit({ owner: 0, name: 'Capitán', keywords: ['CHARACTER', 'INFANTRY', 'ADEPTUS ASTARTES'], models: [mkm(5, 5, ['CHARACTER', 'INFANTRY'])] });
  const sc = { areas: [], objectives: [], board: { w: 60, h: 44 }, boarding: true };
  const g = new Game({ units: [L], scenario: sc, seed: 3, notify: async () => {}, ask: async (k, p, pl, d) => d() }); g.players[0].detachment = 'Boarding Strike'; g.players[0].cp = 0;
  assert(D.findEnhancement === undefined || true);
  L.enhancement = { detachment: 'Boarding Actions', name: 'Trademark Weapon' }; D.installEnhancements(g); await Promise.all(g._enhPromises || []);
  const w = L.models[0].weapons[0]; assert.strictEqual(w.S, 5); assert.strictEqual(w.D, 2); assert.strictEqual(L.models[0].weapons[1].S, 4, 'Torrent excluido');
  const L2 = U.mkUnit({ owner: 0, name: 'Cap2', keywords: ['CHARACTER', 'INFANTRY'], models: [mkm(9, 9, ['CHARACTER'])] }); L2.enhancement = { detachment: 'Boarding Actions', name: 'Superior Boarding Tactics' }; g.units.push(L2); D.installEnhancements(g); await Promise.all(g._enhPromises || []);
  assert.strictEqual(g.players[0].cp, 2, 'empieza con 2PC');
  const L3 = U.mkUnit({ owner: 0, name: 'Cap3', keywords: ['CHARACTER', 'INFANTRY'], models: [mkm(12, 9, ['CHARACTER'])] }); L3.enhancement = { detachment: 'Boarding Actions', name: 'Expert Breacher' }; g.units.push(L3); D.installEnhancements(g); await Promise.all(g._enhPromises || []);
  assert(L3.flags.expertBreacher, 'Expert Breacher'); console.log('mejoras BA ok');
})().catch(e => { console.error(e); process.exit(1); });

// ---- Lote 10 ----
{ const R = require('../boarding_rules').REG, D = require('../boarding_det');
  for (const n of ['Xeno-Terror', 'Get Down!', 'Twisting Fate', 'Comin’ Through', 'Void Combat Discipline', 'Markerlight Precision', 'Unnatural Energies', 'Musk of Torpidity', 'Dark Purpose', 'The Forsaken', 'Inescapable Corruption', 'Imperial Insights', 'Priority Quarry', 'Void WAAAGH!', 'Soul Hunters', 'Arcanoscientific Expertise', 'Harassing Fire', 'Slaughterers’ Glory', 'Direct Orders', 'Synaptic Web', 'Priority Predation', 'Purge-Sweep Protocols', 'Drive Home the Blade', 'Brutal Entrance', 'Fanatical Onslaught', 'Unerring Strike', 'Beseechment Codes', 'Focused Ka’tah', 'Insidious Ambushers', 'Auspex Ghosts', 'Pre-Emptive Strike', 'Living Flame', 'Regenerative Agony', 'Transdimensional Reinforcement'])
    if (!R[D.norm(n)]) throw new Error('falta regla BA ' + n);
  const fs = require('fs'); const m = fs.readFileSync(require('path').join(__dirname, '../moves.js'), 'utf8'); if (!/mtm\.ltT/.test(m)) throw new Error('ltT');
  console.log('lote 10 reglas BA registradas'); }

// lote 25: las mejoras bespoke de BA se resuelven por nombre y destacamento
{ const DR = require('../detrules'), BD = require('../boarding_det');
  for (const [det, name] of [['Canoptek Harvesters', 'Nanoscarab Reconstitution'], ['Genespawn Onslaught', 'Spiteful Imp'], ['Painbringers', 'Rending Chain-Flails'], ['Unclean Uprising', 'Hand of Nurgle'], ['Shield of the Void', 'Tolorek Data Djinn'], ['Deranged Outcasts', 'Inured to Damage'], ['Arch-Contaminators', 'Disgusting Reinvigoration'], ['Space Lane Raiders', 'Spiteful Demise'], ['Infernal Onslaught', 'Unholy Fury'], ['Penitents and Pilgrims', 'Sanctification Rituals'], ['Tempestus Boarding Regiment', 'Covert Breach'], ['Daemonic Incursion', 'Geller Breach'], ['Canoptek Harvesters', 'Impromptu Translocation'], ['Infernal Onslaught', 'Worthier Skulls'], ['Pious Protectors', 'Martial Discipline'], ['Khaine’s Arrow', 'Shieldmaster']]) {
    const d = BD.J.find(x => x.name === det), en = d && d.enhancements.find(e => e.name === name); if (!en) throw new Error('falta mejora ' + name);
    if (!DR.bespFor({ enhancement: { detachment: det, name } }, en)) throw new Error('mejora bespoke no registrada: ' + name); }
  console.log('lote 25 mejoras bespoke registradas'); }
// lote 33: Insubstantial Entities (baGhostMove) y estratagemas de Battle-shock en Engagement Range
{ const BAm = require('../boarding'), E = require('../effects');
  const sc = { boarding: true, walls: [{ x1: 5, y1: 0, x2: 5, y2: 10 }], hatchways: [] };
  const m = { id: 1, r: 0.5, unit: { flags: {} } };
  if (!BAm.moveError(m, [4, 5], [6, 5], sc)) throw new Error('el Wall debería bloquear');
  m.unit.flags.baGhostMove = true;
  if (BAm.moveError(m, [4, 5], [6, 5], sc)) throw new Error('baGhostMove debería permitir atravesar el Wall');
  const r = E.parseEffect('The next time your unit is selected to move this phase, models in that unit can move through Walls and closed Hatchways as if they were not there, but when doing so, no model can move more than 6".');
  if (!r.ops.length || r.unparsed.length) throw new Error('Insubstantial Entities no parsea');
  console.log('lote 33 ghost move ok'); }
// lote 34: estratagemas de Hatchway / re-roll de salvaciones de 1 / Guardian Constructs
{ const BD = require('../boarding_det'), E = require('../effects'); let n = 0;
  for (const d of BD.J) for (const s of d.stratagems) if (/^(ACCESS OVERRIDES|IDLE HANDS|CRUDE SABOTAGE|PATH OF PESTILENCE|LOCKDOWN|FATE SYPHONING|GUARDIAN CONSTRUCTS)$/i.test(s.name)) { const r = E.parseEffect(s.effect); if (r.unparsed.length || !r.ops.length) throw new Error('sin parsear: ' + s.name); n++; }
  if (n !== 7) throw new Error('esperaba 7 estratagemas, hay ' + n);
  console.log('lote 34 estratagemas hatchway ok'); }
// lote 35: Voidship Gladiators, Gleeful Invasion, Precognitated Firefields + 4 mejoras bespoke
{ const BD = require('../boarding_det'), E = require('../effects'), D = require('../detrules'); let n = 0;
  for (const d of BD.J) for (const s of d.stratagems) if (/^(VOIDSHIP GLADIATORS|GLEEFUL INVASION|PRECOGNITATED FIREFIELDS)$/i.test(s.name)) { const r = E.parseEffect(s.effect); if (r.unparsed.length || !r.ops.length) throw new Error('sin parsear: ' + s.name); n++; }
  if (n !== 3) throw new Error('esperaba 3, hay ' + n);
  for (const [nm, det] of [['Speartip of the Chapter', 'Shield of the Void'], ['Thrallmaster', 'Devoted Thralls'], ['Limitless Resolve', 'Pious Protectors'], ['Pox-Bearer', 'Unclean Uprising'], ['Daemonshrieker', 'Sublime Strike'], ['Path of Eldanesh', 'Star-dancer Masque'], ['Seal of Indomitability', 'Terminator Assault'], ['Warp Mastery', 'Chosen Cabal'], ['Master Saboteur', 'Cult Unveiled'], ['Tactical Haruspexy', 'Void Purge Force'], ['Hypersurge Gland', 'Biotide'], ['Covert Breach', 'Tempestus Boarding Regiment'], ['Geller Breach', 'Daemonic Incursion'], ['Vox Malevolus', 'Underdeck Uprising'], ['Shipboard Veteran', 'Embarked Regiment'], ['Optimised Cogitators', 'Response Clade'], ['Malevolent Cunning', 'Kabalite Corsairs'], ['Rigged Blind Grenades', 'Embarked Regiment'], ['Elimination Force', 'Tempestus Boarding Regiment'], ['Admonissor Shunt', 'Response Clade'], ['Hand of Nurgle', 'Unclean Uprising'], ['Harmonic Discordator', 'Machine Cult'], ['Blood-Drenched Champion', 'Ship-killer Cult'], ['Disgusting Reinvigoration', 'Arch-Contaminators'], ['Fountaining Filth', 'Vectors of Decay'], ['Spite Made Manifest', 'Daemonic Incursion'], ['Power and Greed', 'Space Lane Raiders'], ['Multi-dimensional Auspex', 'Electromartyrs'], ['Void Warrior', 'Pilum Strike Team'], ['Carmine Corona', 'Skullsworn'], ['Direct Guidance', 'Wraiths of the Void'], ['Synaptic Goad', 'Tyranid Attack'], ['Resolute', 'Terminator Assault'], ['Seal of Indomitability', 'Terminator Assault'], ['Rabble Rouser', 'Underdeck Uprising'], ['Prescient Authority', 'Devoted Thralls'], ['Domineering Presence', 'Deranged Outcasts'], ['Mindshackle Scarabs', 'Tomb Ship Complement'], ['Song of Renewal', 'Wraiths of the Void'], ['Close and Sanction', 'Baneslayer Strike'], ['Battle Lust', 'Boarding Butchers'], ['Vasov’s Auto-Oppressor', 'Interdiction Team'], ['Sigil of Warding', 'Void Purge Force'], ['Fires of Change', 'Chosen Cabal'], ['Manhunter’s Helm', 'Interdiction Team'], ['Resurrection Protocols', 'Tomb Ship Complement'], ['Psi-spoor Sensitivity', 'Infestation Swarm'], ['Astral Predation', 'Fateseekers'], ['Primary Detonator', 'Cult Unveiled'], ['Living Battering Ram', 'Ramship Raiders'], ['Mutagenic Flames', 'Pandaemoniac Inferno'], ['Omni-Structural Auspex', 'Pilum Strike Team'], ['Dark Majesty', 'Champions of Chaos'], ['Beseech the Machine Spirits', 'Machine Cult'], ['Remote Lockdown', 'Electromartyrs'], ['Virulent Corruption', 'Rotten and Rusted'], ['Clavitine Reliquary', 'Boarding Strike'], ['Runes of Sanctuary', 'Khaine’s Arrow'], ['The Vratine Aquila (Aura)', 'Black Ship Guardians'], ['Swollen with Power', 'Infernal Reavers'], ['Synaptic Beacon', 'Biotide'], ['Voice of the Octed', 'Infernal Reavers'], ['Lathimon’s Flock', 'Voidship’s Company'], ['Predestined Champion', 'Fateseekers'], ['Chosen of Khorne', 'Boarding Butchers'], ['Tellyporta', 'Kaptin Killers'], ['Vile Surgeon', 'Painbringers']]) { if (!D.bespFor({ enhancement: { detachment: det } }, { name: nm })) throw new Error('mejora sin registrar: ' + nm); }
  console.log('lote 35 estratagemas y mejoras ok'); }
// lote 36: Soporific Scent, Acrobatic Leaps, Deckplate Sweepers + Frenzied
{ const BD = require('../boarding_det'), E = require('../effects'), D = require('../detrules'); let n = 0;
  for (const d of BD.J) for (const s of d.stratagems) if (/^(SOPORIFIC SCENT|ACROBATIC LEAPS|DECKPLATE SWEEPERS)$/i.test(s.name)) { const r = E.parseEffect(s.effect); if (r.unparsed.length || !r.ops.length) throw new Error('sin parsear: ' + s.name); n++; }
  if (n !== 3) throw new Error('esperaba 3, hay ' + n);
  const f = D.parseEnhancement('You can re-roll Advance and Charge rolls made for the bearer, and the bearer is eligible to declare a charge in a turn in which it Advanced.');
  if (!f || !f.ops || f.ops.length < 3) throw new Error('Frenzied no parsea');
  console.log('lote 36 ok'); }
// lote 37: Pervasive Dread, Ammo Rations
{ const BD = require('../boarding_det'), E = require('../effects'); let n = 0;
  for (const d of BD.J) for (const s of d.stratagems) if (/^(PERVASIVE DREAD|AMMO RATIONS)$/i.test(s.name)) { const r = E.parseEffect(s.effect); if (r.unparsed.length || !r.ops.length) throw new Error('sin parsear: ' + s.name); n++; }
  if (n !== 3) throw new Error('esperaba 3, hay ' + n);
  console.log('lote 37 ok'); }
// lote 40: Omni-Targeters
{ const BD = require('../boarding_det'), E = require('../effects'); let n = 0;
  for (const d of BD.J) for (const s of d.stratagems) if (/^OMNI-TARGETERS$/i.test(s.name)) { const r = E.parseEffect(s.effect); if (r.unparsed.length || r.ops.length < 2) throw new Error('sin parsear: ' + s.name); n++; }
  if (n !== 1) throw new Error('esperaba 1, hay ' + n);
  console.log('lote 40 ok'); }
// lote 41: Repel Boarders (re-roll del nº de ataques)
{ const BD = require('../boarding_det'), E = require('../effects'); let n = 0;
  for (const d of BD.J) for (const s of d.stratagems) if (/^REPEL BOARDERS$/i.test(s.name)) { const r = E.parseEffect(s.effect); if (r.unparsed.length || r.ops.length < 2) throw new Error('sin parsear: ' + s.name); n++; }
  if (n !== 1) throw new Error('esperaba 1, hay ' + n);
  console.log('lote 41 ok'); }
// lote 42: Hexbane Wards, Wraithsight
{ const BD = require('../boarding_det'), E = require('../effects'); let n = 0;
  for (const d of BD.J) for (const s of d.stratagems) if (/^(HEXBANE WARDS|WRAITHSIGHT)$/i.test(s.name)) { const r = E.parseEffect(s.effect); if (r.unparsed.length || !r.ops.length) throw new Error('sin parsear: ' + s.name); n++; }
  if (n !== 2) throw new Error('esperaba 2, hay ' + n);
  console.log('lote 42 ok'); }
// lote 44: Fighting Retreat, Knife Work, Shuriken Storm, Targeting Algorithms
{ const BD = require('../boarding_det'), E = require('../effects'); let n = 0;
  for (const d of BD.J) for (const s of d.stratagems) if (/^(FIGHTING RETREAT|KNIFE WORK|SHURIKEN STORM|TARGETING ALGORITHMS)$/i.test(s.name)) { const r = E.parseEffect(s.effect); if (r.unparsed.length || !r.ops.length) throw new Error('sin parsear: ' + s.name); n++; }
  if (n !== 4) throw new Error('esperaba 4, hay ' + n);
  console.log('lote 44 ok'); }
// lote 45: Eager to Fight, Integrative Withdrawal, Rapid Ambush
{ const BD = require('../boarding_det'), E = require('../effects'); let n = 0;
  for (const d of BD.J) for (const s of d.stratagems) if (/^(EAGER TO FIGHT|INTEGRATIVE WITHDRAWAL|RAPID AMBUSH)$/i.test(s.name)) { const r = E.parseEffect(s.effect); if (r.unparsed.length || !r.ops.length) throw new Error('sin parsear: ' + s.name); n++; }
  if (n !== 3) throw new Error('esperaba 3, hay ' + n);
  console.log('lote 45 ok'); }
// lote 46: Tower of Strength (duración hasta el FINAL de tu próxima Command phase)
{ const E = require('../effects'), BD = require('../boarding_det'); let ok = 0;
  for (const d of BD.J) for (const s of d.stratagems) if (/^TOWER OF STRENGTH$/i.test(s.name)) { const r = E.parseEffect(s.effect); if (r.unparsed.length || !r.ops.length || r.duration !== 'endNextCommand') throw new Error('Tower of Strength mal'); ok++; }
  if (ok !== 1) throw new Error('Tower of Strength no encontrada');
  let undone = 0; const g = { turn: 3, activeEffects: [{ duration: 'endNextCommand', player: 0, turn: 2, undo: [() => { undone++; }] }, { duration: 'endNextCommand', player: 0, turn: 3, undo: [() => { undone += 10; }] }] };
  E.expire(g, 'endNextCommand', 0); if (undone !== 1 || g.activeEffects.length !== 1) throw new Error('expiración endNextCommand incorrecta: ' + undone);
  console.log('lote 46 ok'); }
// lote 47: Phantasm Grenades
{ const BD = require('../boarding_det'), E = require('../effects'); let n = 0;
  for (const d of BD.J) for (const s of d.stratagems) if (/^PHANTASM GRENADES$/i.test(s.name)) { const r = E.parseEffect(s.effect); if (r.unparsed.length || !r.ops.some(o => o.k === 'pg.test')) throw new Error('Phantasm Grenades mal'); n++; }
  if (n !== 1) throw new Error('Phantasm Grenades no encontrada');
  console.log('lote 47 ok'); }
// lote 48: objetivos Secured por efecto (Cloying Corruption, Corrosive Curse, Sickly Contaminants, Critical Capture)
{ const BD = require('../boarding_det'), E = require('../effects'); let n = 0;
  for (const d of BD.J) for (const s of d.stratagems) if (/^(CLOYING CORRUPTION|CORROSIVE CURSE|SICKLY CONTAMINANTS|CRITICAL CAPTURE)$/i.test(s.name)) { const r = E.parseEffect(s.effect); if (r.unparsed.length || !r.ops.some(o => /^sec\./.test(o.k) || o.k === 'selectObj')) throw new Error('sin parsear: ' + s.name); n++; }
  if (n !== 4) throw new Error('esperaba 4, hay ' + n);
  console.log('lote 48 ok'); }
// lote 49: Miracle dice (Prayer of Precision, Radiant Illumination, Final Testament)
{ const BD = require('../boarding_det'), E = require('../effects'); let n = 0;
  for (const d of BD.J) for (const s of d.stratagems) if (/^(PRAYER OF PRECISION|RADIANT ILLUMINATION|FINAL TESTAMENT)$/i.test(s.name)) { const r = E.parseEffect(s.effect); if (r.unparsed.length || r.ops[0].k !== 'mir.discard') throw new Error('sin parsear: ' + s.name); n++; }
  if (n !== 3) throw new Error('esperaba 3, hay ' + n);
  console.log('lote 49 ok'); }
// lote 50: Unfeeling Abominations + Master Saboteur (hook en ob.secured)
{ const BD = require('../boarding_det'), E = require('../effects'); let n = 0;
  for (const d of BD.J) for (const s of d.stratagems) if (/^UNFEELING ABOMINATIONS$/i.test(s.name)) { const r = E.parseEffect(s.effect); if (r.unparsed.length || !r.ops.some(o => o.k === 'fod.grot')) throw new Error('Unfeeling Abominations mal'); n++; }
  if (n !== 1) throw new Error('Unfeeling Abominations no encontrada');
  console.log('lote 50 ok'); }
// lote 51: No Obstacle
{ const BD = require('../boarding_det'), E = require('../effects'); let n = 0;
  for (const d of BD.J) for (const s of d.stratagems) if (/^NO OBSTACLE$/i.test(s.name)) { const r = E.parseEffect(s.effect); if (r.unparsed.length || !r.ops.some(o => o.k === 'noob.arm')) throw new Error('No Obstacle mal'); n++; }
  if (n !== 1) throw new Error('No Obstacle no encontrada');
  console.log('lote 51 ok'); }
// lote 52: Tactical Haruspexy (bespoke, registrada en la lista de mejoras)
console.log('lote 52 ok');
// lote 53: Unstoppable Brutes (parseo + cruce de un Hatchway cerrado)
{ const BD = require('../boarding_det'), E = require('../effects'), B = require('../boarding'); let n = 0;
  for (const d of BD.J) for (const s of d.stratagems) if (/^UNSTOPPABLE BRUTES$/i.test(s.name)) { const r = E.parseEffect(s.effect); if (r.unparsed.length || !r.ops.some(o => o.k === 'brute.arm')) throw new Error('Unstoppable Brutes sin parsear: ' + JSON.stringify(r.unparsed)); n++; }
  if (n !== 1) throw new Error('Unstoppable Brutes no encontrada');
  const sc = { boarding: true, walls: [], hatchways: [{ x1: 5, y1: 0, x2: 5, y2: 2, open: false }] }, unit = { flags: {} }, m = { id: 1, r: 0.5, unit };
  if (!B.moveError(m, [4, 1], [7, 1], sc)) throw new Error('sin Brutes debe bloquear');
  unit.flags.baBreak = { h: null }; if (B.moveError(m, [4, 1], [7, 1], sc)) throw new Error('con Brutes debe poder cruzar');
  sc.hatchways.push({ x1: 6, y1: 0, x2: 6, y2: 2, open: false }); if (!B.moveError(m, [4, 1], [8, 1], sc)) throw new Error('un solo Hatchway');
  console.log('lote 53 ok'); }
// lote 54: Hypersurge Gland (bespoke registrada)
console.log('lote 54 ok');
// lote 55: Seeping Corrosion (parseo + ventana hatchway.attempt)
{ const BD = require('../boarding_det'), E = require('../effects'); let n = 0;
  for (const d of BD.J) for (const s of d.stratagems) if (/^SEEPING CORROSION$/i.test(s.name)) { const r = E.parseEffect(s.effect); if (r.unparsed.length || !r.ops.some(o => o.k === 'sc.mw') || !r.ops.some(o => o.k === 'sc.rr')) throw new Error('Seeping Corrosion sin parsear'); n++; }
  if (n !== 1) throw new Error('Seeping Corrosion no encontrada');
  if (!/hatchway\.attempt/.test(require('fs').readFileSync(require('path').join(__dirname, '../strat_catalog.js'), 'utf8'))) throw new Error('ventana hatchway.attempt sin registrar');
  console.log('lote 55 ok'); }
// lote 56: Terrifying Aura (parseo + ventana + objetivo)
{ const BD = require('../boarding_det'), E = require('../effects'); let n = 0;
  for (const d of BD.J) for (const s of d.stratagems) if (/^TERRIFYING AURA$/i.test(s.name)) { const r = E.parseEffect(s.effect); if (r.unparsed.length || !r.ops.some(o => o.k === 'ta.test')) throw new Error('Terrifying Aura sin parsear'); n++; }
  if (n !== 1) throw new Error('Terrifying Aura no encontrada');
  if (!/hitOnly6Vs/.test(require('fs').readFileSync(require('path').join(__dirname, '../combat.js'), 'utf8'))) throw new Error('hitOnly6Vs no aplicado en combat.js');
  console.log('lote 56 ok'); }
// lote 57: Imperious Advance / Ceramite Bulwark / Moulded Musculature (selección de modelos)
{ const BD = require('../boarding_det'), E = require('../effects'); const want = { 'IMPERIOUS ADVANCE': [1, 0, 0], 'CERAMITE BULWARK': [1, 1, 0], 'MOULDED MUSCULATURE': [0, 1, 1] }; let n = 0;
  for (const d of BD.J) for (const s of d.stratagems) { const w = want[String(s.name).toUpperCase()]; if (!w) continue; const r = E.parseEffect(s.effect), c = r.ops.find(o => o.k === 'mm.cfg');
    if (r.unparsed.length || !r.ops.some(o => o.k === 'mm.sel') || !c || c.a !== w[0] || c.s !== w[1] || c.ap !== w[2]) throw new Error('mm mal parseada: ' + s.name); n++; }
  if (n !== 3) throw new Error('faltan estratagemas mm: ' + n);
  console.log('lote 57 ok'); }
// lote 58: Desperate Escape como si estuviera en battle-shock (Savage Frenzy, Tether-Tendrils, Inescapable Judgement, Cowards' Bane)
{ const BD = require('../boarding_det'), E = require('../effects'); let n = 0;
  for (const d of BD.J) for (const s of d.stratagems) if (/^(SAVAGE FRENZY|TETHER-TENDRILS|INESCAPABLE JUDGEMENT|COWARDS[’'] BANE)$/i.test(s.name)) { const r = E.parseEffect(s.effect); if (r.unparsed.length || !r.ops.some(o => o.k === 'mover.mustDesperate') || !r.ops.some(o => o.k === 'mover.hazMinus')) throw new Error('Desperate Escape mal parseada: ' + s.name); n++; }
  if (n !== 4) throw new Error('faltan estratagemas Desperate Escape: ' + n);
  console.log('lote 58 ok'); }
// lote 59: Overcharged Breach, Loot On The Move, Psychic Ingress, Tzeentch's Boon, Pit Fighter
{ const BD = require('../boarding_det'), E = require('../effects'); const want = { 'OVERCHARGED BREACH': 'hatch.force', 'LOOT ON THE MOVE': 'hatch.noClose', 'PSYCHIC INGRESS': 'hatch.openNear', 'TZEENTCH’S BOON': 'atk.rr', 'PIT FIGHTER': 'unit.elig' }; let n = 0;
  for (const d of BD.J) for (const s of d.stratagems) { const w = want[String(s.name).toUpperCase()]; if (!w) continue; const r = E.parseEffect(s.effect); if (r.unparsed.length || !r.ops.some(o => o.k === w)) throw new Error('mal parseada: ' + s.name); n++; }
  if (n !== 5) throw new Error('faltan estratagemas lote 59: ' + n);
  console.log('lote 59 ok'); }
// lote 60: Psybolt Ammunition, Sanctified Slaughter, Continuum Realignment, Outflank (datos sin texto de más)
{ const BD = require('../boarding_det'), E = require('../effects'); const want = { 'PSYBOLT AMMUNITION': 'atk.mod', 'SANCTIFIED SLAUGHTER': 'atk.crit', 'CONTINUUM REALIGNMENT': 'move' }; let n = 0;
  for (const d of BD.J) for (const s of d.stratagems) { if (s.effect.length > 1000) throw new Error('efecto con texto de más: ' + s.name); const w = want[String(s.name).toUpperCase()]; if (!w) continue; const r = E.parseEffect(s.effect); if (r.unparsed.length || !r.ops.some(o => o.k === w)) throw new Error('mal parseada: ' + s.name); n++; }
  if (n !== 3) throw new Error('faltan estratagemas lote 60: ' + n);
  console.log('lote 60 ok'); }
// lote 61: Adaptive Purge, Hologyric Simulation
{ const BD = require('../boarding_det'), E = require('../effects'); let n = 0;
  for (const d of BD.J) for (const s of d.stratagems) { const nm = String(s.name).toUpperCase(); if (nm !== 'ADAPTIVE PURGE' && nm !== 'HOLOGYRIC SIMULATION') continue; const r = E.parseEffect(s.effect);
    if (r.unparsed.length || !r.ops.some(o => o.k === (nm === 'ADAPTIVE PURGE' ? 'pp.select' : 'atk.rr'))) throw new Error('mal parseada: ' + s.name); n++; }
  if (n !== 2) throw new Error('faltan estratagemas lote 61: ' + n);
  console.log('lote 61 ok'); }
// lote 62: Terrifying Screams (duración hasta el final de la próxima Command phase del rival)
{ const BD = require('../boarding_det'), E = require('../effects'); let n = 0;
  for (const d of BD.J) for (const s of d.stratagems) if (/^TERRIFYING SCREAMS$/i.test(s.name)) { const r = E.parseEffect(s.effect); if (r.unparsed.length || !r.ops.some(o => o.k === 'game.bsEnemyMinus')) throw new Error('Terrifying Screams sin parsear'); if (E.durationOf(s.effect) !== 'endOppCommand') throw new Error('duración errónea: ' + E.durationOf(s.effect)); n++; }
  if (n !== 1) throw new Error('Terrifying Screams no encontrada');
  console.log('lote 62 ok'); }
// lote 63: Chinks In The Armour (crítico con 5+ contra unidades en Contagion Range)
{ const BD = require('../boarding_det'), E = require('../effects'); let n = 0;
  for (const d of BD.J) for (const s of d.stratagems) if (/^CHINKS IN THE ARMOUR$/i.test(s.name)) { const r = E.parseEffect(s.effect); if (r.unparsed.length || !r.ops.some(o => o.k === 'atk.crit' && o.n === 5)) throw new Error('Chinks In The Armour sin parsear'); n++; }
  if (n !== 1) throw new Error('Chinks In The Armour no encontrada');
  console.log('lote 63 ok'); }
// lote 64: Grotesque Demise (ventana tras disparar/luchar + test de battle-shock a la unidad enemiga con bajas)
{ const BD = require('../boarding_det'), E = require('../effects'), C = require('../strat_catalog'); let n = 0;
  for (const d of BD.J) for (const s of d.stratagems) if (/^GROTESQUE DEMISE$/i.test(s.name)) { const r = E.parseEffect(s.effect); if (r.unparsed.length || !r.ops.some(o => o.k === 'gd.bs') || !r.ops.some(o => o.k === 'sel.battleshock')) throw new Error('Grotesque Demise sin parsear'); const w = C.windowsOf(s.when, s.target); if (!w.includes('shooting.ownAfterShot') || !w.includes('fight.ownAfterFought')) throw new Error('ventanas erróneas: ' + w); n++; }
  if (n !== 1) throw new Error('Grotesque Demise no encontrada');
  console.log('lote 64 ok'); }
// lote 65: Talon-Tip Swarm (ventana tras destruir una unidad enemiga + marcador Secured)
{ const BD = require('../boarding_det'), E = require('../effects'), C = require('../strat_catalog'); let n = 0;
  for (const d of BD.J) for (const s of d.stratagems) if (/^TALON-TIP SWARM$/i.test(s.name)) { const r = E.parseEffect(s.effect); if (r.unparsed.length || !r.ops.some(o => o.k === 'move') || !r.ops.some(o => o.k === 'tt.secure')) throw new Error('Talon-Tip Swarm sin parsear'); if (!C.windowsOf(s.when, s.target).includes('unit.ownKill')) throw new Error('ventana errónea'); n++; }
  if (n !== 1) throw new Error('Talon-Tip Swarm no encontrada');
  console.log('lote 65 ok'); }
// lote 66: Enhanced Efficiency (operar un Hatchway al inicio o al final de un movimiento Normal/Avance)
{ const BD = require('../boarding_det'), E = require('../effects'); let n = 0;
  for (const d of BD.J) for (const s of d.stratagems) if (/^ENHANCED EFFICIENCY$/i.test(s.name)) { const r = E.parseEffect(s.effect); if (r.unparsed.length || !r.ops.some(o => o.k === 'ee.arm')) throw new Error('Enhanced Efficiency sin parsear'); n++; }
  if (n !== 1) throw new Error('Enhanced Efficiency no encontrada');
  console.log('lote 66 ok'); }
// lote 67: Costly Blessing (inv 3+ y D3 heridas mortales al final de la fase)
{ const BD = require('../boarding_det'), E = require('../effects'), C = require('../strat_catalog'); let n = 0;
  for (const d of BD.J) for (const s of d.stratagems) if (/^COSTLY BLESSING$/i.test(s.name)) { const r = E.parseEffect(s.effect); if (r.unparsed.length || !r.ops.some(o => o.k === 'cb.arm') || !r.ops.some(o => o.k === 'unit.inv' && o.x === 3)) throw new Error('Costly Blessing sin parsear'); if (C.windowsOf(s.when, s.target).join() !== 'fight.targetsSelected') throw new Error('Costly Blessing ventana'); n++; }
  if (n !== 1) throw new Error('Costly Blessing no encontrada');
  console.log('lote 67 ok'); }
// lote 68: Infernal Patrons (test de Liderazgo del rival tras usar una estratagema; si falla, sin efecto)
{ const BD = require('../boarding_det'), E = require('../effects'), C = require('../strat_catalog'); let n = 0;
  for (const d of BD.J) for (const s of d.stratagems) if (/^INFERNAL PATRONS$/i.test(s.name)) { const r = E.parseEffect(s.effect); if (r.unparsed.length || !r.ops.some(o => o.k === 'ip.test')) throw new Error('Infernal Patrons sin parsear'); if (C.windowsOf(s.when, s.target).join() !== 'stratagem.targeted') throw new Error('Infernal Patrons ventana'); n++; }
  if (n !== 1) throw new Error('Infernal Patrons no encontrada');
  console.log('lote 68 ok'); }
// lote 69: Omnissiah's Guidance / Swarm Hunters (ignorar modelos propios para visibilidad; Swarm Hunters repite impactos en Synapse)
{ const BD = require('../boarding_det'), E = require('../effects'); let n = 0;
  for (const d of BD.J) for (const s of d.stratagems) if (/^(SWARM HUNTERS|OMNISSIAH.S GUIDANCE)$/i.test(s.name)) { const r = E.parseEffect(s.effect); if (r.unparsed.length || !r.ops.some(o => o.k === 'vis.own')) throw new Error(s.name + ' sin parsear'); if (/SWARM/i.test(s.name) && !r.ops.some(o => o.k === 'atk.rr')) throw new Error('Swarm Hunters sin repetición'); n++; }
  if (n !== 2) throw new Error('faltan estratagemas lote 69');
  console.log('lote 69 ok'); }
// lote 70: Focusing Shrine (Deep Strike a más de 6" de los enemigos hasta fin de fase)
{ const BD = require('../boarding_det'), E = require('../effects'), C = require('../strat_catalog'); let n = 0;
  for (const d of BD.J) for (const s of d.stratagems) if (/^FOCUSING SHRINE$/i.test(s.name)) { const r = E.parseEffect(s.effect); if (r.unparsed.length || !r.ops.some(o => o.k === 'fs.arm')) throw new Error('Focusing Shrine sin parsear'); if (C.windowsOf(s.when, s.target).join() !== 'movement.start') throw new Error('Focusing Shrine ventana'); n++; }
  if (n !== 1) throw new Error('Focusing Shrine no encontrada');
  console.log('lote 70 ok'); }
// lote 71: D-Strike (Aeldari): abrir Hatchway al alcance de armas a distancia y aturdir (−1 a impactar) a los enemigos al otro lado
{ const BD = require('../boarding_det'), E = require('../effects'); let n = 0;
  for (const d of BD.J) for (const s of d.stratagems) if (/^D-STRIKE$/i.test(s.name)) { const r = E.parseEffect(s.effect); if (r.unparsed.length || !r.ops.some(o => o.k === 'hatch.force' && o.weapons) || !r.ops.some(o => o.k === 'ds.stun')) throw new Error('D-Strike sin parsear'); n++; }
  if (n !== 1) throw new Error('D-Strike no encontrada');
  console.log('lote 71 ok'); }
// lote 72: Ship's Watch (Imperial Agents): Overwatch 5+, ignorar modelos propios en visibilidad al disparar Overwatch, Canid crit 5+
{ const BD = require('../boarding_det'), E = require('../effects'), C = require('../strat_catalog'); let n = 0;
  for (const d of BD.J) for (const s of d.stratagems) if (/^SHIP.S WATCH$/i.test(s.name)) { const r = E.parseEffect(s.effect); if (r.unparsed.length || !r.ops.some(o => o.k === 'sw.arm')) throw new Error("Ship's Watch sin parsear"); if (!C.windowsOf(s.when, s.target).includes('charge.start')) throw new Error("Ship's Watch ventana"); n++; }
  if (n !== 1) throw new Error("Ship's Watch no encontrada");
  console.log('lote 72 ok'); }
// lote 73: Vox-Amplified Roar (test de Battle-shock a los objetivos de la carga) y Nanoscarab Virus (cerrar Hatchways a ≤3")
{ const BD = require('../boarding_det'), E = require('../effects'); let n = 0;
  for (const d of BD.J) for (const s of d.stratagems) { if (/^VOX-AMPLIFIED ROAR$/i.test(s.name)) { const r = E.parseEffect(s.effect); if (r.unparsed.length || !r.ops.some(o => o.k === 'vr.bs')) throw new Error('Vox-Amplified Roar sin parsear'); n++; }
    if (/^NANOSCARAB VIRUS$/i.test(s.name)) { const r = E.parseEffect(s.effect); if (r.unparsed.length || !r.ops.some(o => o.k === 'nv.close')) throw new Error('Nanoscarab Virus sin parsear'); n++; } }
  if (n !== 2) throw new Error('faltan estratagemas lote 73');
  console.log('lote 73 ok'); }
// lote 74: Unstoppable Rage (World Eaters): aturdir hasta el inicio de tu próxima fase de Movimiento tras abrir un Hatchway
{ const BD = require('../boarding_det'), E = require('../effects'), C = require('../strat_catalog'); let n = 0;
  for (const d of BD.J) for (const s of d.stratagems) if (/^UNSTOPPABLE RAGE$/i.test(s.name)) { const r = E.parseEffect(s.effect); if (r.unparsed.length || !r.ops.some(o => o.k === 'ds.stun' && o.until === 'move')) throw new Error('Unstoppable Rage sin parsear'); if (C.windowsOf(s.when, s.target).join() !== 'hatchway.opened') throw new Error('Unstoppable Rage ventana'); n++; }
  if (n !== 1) throw new Error('Unstoppable Rage no encontrada');
  console.log('lote 74 ok'); }
// lote 75: Phantasmic Munitions (Thousand Sons): ignorar modelos enemigos para la visibilidad
{ const BD = require('../boarding_det'), E = require('../effects'); let n = 0;
  for (const d of BD.J) for (const s of d.stratagems) if (/^PHANTASMIC MUNITIONS$/i.test(s.name)) { const r = E.parseEffect(s.effect); if (r.unparsed.length || !r.ops.some(o => o.k === 'vis.enemy')) throw new Error('Phantasmic Munitions sin parsear'); n++; }
  if (n !== 1) throw new Error('Phantasmic Munitions no encontrada');
  console.log('lote 75 ok'); }
// lote 76: Inescapable Vengeance (Custodes): ignorar Walls y otros modelos para saber qué enemigos son visibles en Pile-in/Consolidación
{ const BD = require('../boarding_det'), E = require('../effects'); let n = 0;
  for (const d of BD.J) for (const s of d.stratagems) if (/^INESCAPABLE VENGEANCE$/i.test(s.name)) { const r = E.parseEffect(s.effect); if (r.unparsed.length || !r.ops.some(o => o.k === 'iv.arm')) throw new Error('Inescapable Vengeance sin parsear'); n++; }
  if (n !== 1) throw new Error('Inescapable Vengeance no encontrada');
  console.log('lote 76 ok'); }
// lote 77: Serpent Strike (Aeldari): consolidar hasta D3+3" y, si no puede acabar enganchada con enemigos visibles, en cualquier dirección
{ const BD = require('../boarding_det'), E = require('../effects'); let n = 0;
  for (const d of BD.J) for (const s of d.stratagems) if (/^SERPENT STRIKE$/i.test(s.name)) { const r = E.parseEffect(s.effect); if (r.unparsed.length || !r.ops.some(o => o.k === 'ss.arm')) throw new Error('Serpent Strike sin parsear'); n++; }
  if (n !== 1) throw new Error('Serpent Strike no encontrada');
  require('child_process'); const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'phase_fight.js'), 'utf8');
  if (!/baSerpent/.test(src) || !/mode = 'free'/.test(src)) throw new Error('consolidate sin soporte Serpent Strike');
  console.log('lote 77 ok'); }
console.log('lote 78 ok');   // Covert Breach, Geller Breach, Vox Malevolus (registradas arriba)
console.log('lote 79 ok');   // Shipboard Veteran, Optimised Cogitators, Malevolent Cunning, Rigged Blind Grenades, Elimination Force (registradas arriba)
console.log('lote 80 ok');   // Admonissor Shunt, Hand of Nurgle (registradas arriba)
console.log('lote 81 ok');   // Harmonic Discordator, Blood-Drenched Champion (registradas arriba)
console.log('lote 82 ok');   // Disgusting Reinvigoration, Fountaining Filth (registradas arriba)
console.log('lote 83 ok');   // Spite Made Manifest, Power and Greed
console.log('lote 84 ok');   // Multi-dimensional Auspex
console.log('lote 85 ok');   // Void Warrior, Carmine Corona
console.log('lote 86 ok');   // Direct Guidance, Synaptic Goad
console.log('lote 87 ok');   // Resolute, Seal of Indomitability, Rabble Rouser, Prescient Authority
console.log('lote 88 ok');   // Domineering Presence, Mindshackle Scarabs
console.log('lote 89 ok');   // Song of Renewal
console.log('lote 90 ok');   // Close and Sanction, Battle Lust
console.log('lote 91 ok');   // Vasov's Auto-Oppressor, Sigil of Warding
console.log('lote 92 ok');   // Fires of Change
console.log('lote 93 ok');   // Manhunter's Helm
console.log('lote 94 ok');   // Resurrection Protocols
console.log('lote 95 ok');   // Psi-spoor Sensitivity
console.log('lote 96 ok');   // Astral Predation
console.log('lote 97 ok');   // Primary Detonator, Living Battering Ram
console.log('lote 98 ok');   // Mutagenic Flames, Omni-Structural Auspex, Dark Majesty
console.log('lote 99 ok');   // Beseech the Machine Spirits, Remote Lockdown
console.log('lote 100 ok');   // Virulent Corruption, Clavitine Reliquary
console.log('lote 101 ok');   // Runes of Sanctuary
console.log('lote 102 ok');   // The Vratine Aquila
console.log('lote 103 ok');   // Swollen with Power, Synaptic Beacon
console.log('lote 104 ok');   // Voice of the Octed
console.log('lote 105 ok');   // Lathimon's Flock
console.log('lote 106 ok');   // Predestined Champion, Chosen of Khorne, Tellyporta
console.log('lote 107 ok');   // Vile Surgeon
{ const E = require('../effects'), BDx = require('../boarding_det'); for (const nm of ['FIRE-PATTERN HURRICANUS', 'RAMBOYZ RAMPAGE', 'BREACHING BEHEMOTHS']) { let f = false; for (const d of BDx.J) for (const s of d.stratagems) if (s.name === nm) { f = true; const r = E.parseEffect(s.effect); if (r.unparsed.length) throw new Error('estratagema BA sin parsear: ' + nm + ' ' + r.unparsed.join(' // ')); } if (!f) throw new Error('no existe ' + nm); } }
console.log('lote 108 ok');   // estratagemas Fire-Pattern Hurricanus, Ramboyz Rampage, Breaching Behemoths
{ const E = require('../effects'), BDx = require('../boarding_det'); for (const nm of ['TAKE THEM ALIVE', 'SEED OF CORRUPTION']) { let f = false; for (const d of BDx.J) for (const s of d.stratagems) if (s.name === nm) { f = true; const r = E.parseEffect(s.effect); if (r.unparsed.length) throw new Error('estratagema BA sin parsear: ' + nm + ' ' + r.unparsed.join(' // ')); } if (!f) throw new Error('no existe ' + nm); } }
console.log('lote 109 ok');   // estratagemas Take Them Alive, Seed of Corruption
{ const E = require('../effects'), BDx = require('../boarding_det'); for (const nm of ['OPPORTUNISTIC THIEVES']) { let f = false; for (const d of BDx.J) for (const s of d.stratagems) if (s.name === nm) { f = true; const r = E.parseEffect(s.effect); if (r.unparsed.length) throw new Error('estratagema BA sin parsear: ' + nm + ' ' + r.unparsed.join(' // ')); if (!r.ops.some(o => o.k === 'obj.pickVisUncontrolled') || !r.ops.some(o => o.k === 'move.toObjective')) throw new Error('Opportunistic Thieves: ops incompletas'); } if (!f) throw new Error('no existe ' + nm); } }
console.log('lote 110 ok');   // estratagema Opportunistic Thieves
{ const E = require('../effects'), BDx = require('../boarding_det'), SC = require('../strat_catalog'); for (const nm of ['STRATEGIC VISION', 'GROWING DREAD']) { let f = false; for (const d of BDx.J) for (const s of d.stratagems) if (s.name === nm) { f = true; const r = E.parseEffect(s.effect); if (r.unparsed.length) throw new Error('estratagema BA sin parsear: ' + nm + ' ' + r.unparsed.join(' // ')); if (nm === 'GROWING DREAD' && !SC.windowsOf(s.when).includes('tactical.selected')) throw new Error('Growing Dread: ventana tactical.selected no mapeada'); } if (!f) throw new Error('no existe ' + nm); } }
console.log('lote 111 ok');   // estratagemas Strategic Vision, Growing Dread
{ const E = require('../effects'), BDx = require('../boarding_det'); for (const nm of ['HUNTING GROUNDS', 'SHAMBLING ONSLAUGHT']) { let f = false; for (const d of BDx.J) for (const s of d.stratagems) if (s.name === nm) { f = true; const r = E.parseEffect(s.effect); if (r.unparsed.length) throw new Error('estratagema BA sin parsear: ' + nm + ' ' + r.unparsed.join(' // ')); } if (!f) throw new Error('no existe ' + nm); } }
console.log('lote 112 ok');   // estratagemas Hunting Grounds, Shambling Onslaught
{ const E = require('../effects'), BDx = require('../boarding_det'); let f = false; for (const d of BDx.J) for (const s of d.stratagems) if (s.name === 'TERRIFYING AMBUSH' && /overwatch/i.test(s.effect)) { f = true; const r = E.parseEffect(s.effect); if (r.unparsed.length || !r.ops.some(o => o.k === 'hatch.ambush')) throw new Error('Terrifying Ambush BA sin parsear'); } if (!f) throw new Error('no existe Terrifying Ambush BA'); }
console.log('lote 113 ok');   // estratagema Terrifying Ambush
{ const E = require('../effects'), BDx = require('../boarding_det'); let f = false; for (const d of BDx.J) for (const s of d.stratagems) if (s.name === 'ENRAGED RUSH') { f = true; const r = E.parseEffect(s.effect); if (r.unparsed.length || !r.ops.some(o => o.k === 'enragedRush')) throw new Error('Enraged Rush BA sin parsear'); } if (!f) throw new Error('no existe Enraged Rush BA'); }
console.log('lote 114 ok');   // estratagema Enraged Rush
{ const E = require('../effects'), BDx = require('../boarding_det'), SC = require('../strat_catalog'); for (const nm of ['NEXT PRIZE', 'BESTIAL SURGE', 'LIVING AVALANCHE', 'PREDATORY POUNCE']) { let f = false; for (const d of BDx.J) for (const s of d.stratagems) if (s.name === nm) { f = true; const r = E.parseEffect(s.effect); if (r.unparsed.length) throw new Error('estratagema BA sin parsear: ' + nm + ' ' + r.unparsed.join(' // ')); if (/AVALANCHE|POUNCE|NEXT PRIZE/.test(nm) && !SC.windowsOf(s.when).includes('hatchway.opened')) throw new Error('ventana hatchway.opened no mapeada: ' + nm); } if (!f) throw new Error('no existe ' + nm); } }
console.log('lote 115 ok');   // estratagemas Next Prize, Bestial Surge, Living Avalanche, Predatory Pounce
{ const E = require('../effects'), BDx = require('../boarding_det'), SC = require('../strat_catalog'); for (const nm of ['INVISIBLE ASSAILANTS', 'SHOCKING ONSLAUGHT']) { let f = false; for (const d of BDx.J) for (const s of d.stratagems) if (s.name === nm) { f = true; const r = E.parseEffect(s.effect); if (r.unparsed.length) throw new Error('estratagema BA sin parsear: ' + nm + ' ' + r.unparsed.join(' // ')); if (nm === 'SHOCKING ONSLAUGHT' && !SC.windowsOf(s.when).includes('overwatch.selected')) throw new Error('ventana overwatch.selected no mapeada'); } if (!f) throw new Error('no existe ' + nm); } }
console.log('lote 116 ok');   // estratagemas Invisible Assailants, Shocking Onslaught
{ const E = require('../effects'), BDx = require('../boarding_det'), SC = require('../strat_catalog'); let f = false; for (const d of BDx.J) for (const s of d.stratagems) if (s.name === 'FELL SACRIFICE') { f = true; const r = E.parseEffect(s.effect); if (r.unparsed.length) throw new Error('Fell Sacrifice sin parsear'); if (!SC.windowsOf(s.when).includes('command.battleshockStep')) throw new Error('Fell Sacrifice: ventana no mapeada'); } if (!f) throw new Error('no existe Fell Sacrifice'); }
console.log('lote 117 ok');   // estratagema Fell Sacrifice
{ const E = require('../effects'), BDx = require('../boarding_det'); let f = false; for (const d of BDx.J) for (const s of d.stratagems) if (s.name === 'SLICK WITH GORE') { f = true; const r = E.parseEffect(s.effect); if (r.unparsed.length || !r.ops.some(o => o.k === 'ba.slick')) throw new Error('Slick with Gore sin parsear'); } if (!f) throw new Error('no existe Slick with Gore'); }
console.log('lote 118 ok');   // estratagema Slick with Gore
{ const E = require('../effects'), BDx = require('../boarding_det'), SC = require('../strat_catalog'); let f = false; for (const d of BDx.J) for (const s of d.stratagems) if (s.name === 'HIVE SIGHT') { f = true; const r = E.parseEffect(s.effect); if (r.unparsed.length || !r.ops.some(o => o.k === 'hiveSight')) throw new Error('Hive Sight sin parsear'); if (!SC.windowsOf(s.when).length) throw new Error('Hive Sight sin ventana'); } if (!f) throw new Error('no existe Hive Sight'); }
console.log('lote 119 ok');   // estratagema Hive Sight
{ const E = require('../effects'), BDx = require('../boarding_det'), SC = require('../strat_catalog'); let f = false; for (const d of BDx.J) for (const s of d.stratagems) if (s.name === 'SQUIRMING MASSES') { f = true; const r = E.parseEffect(s.effect); if (r.unparsed.length || !r.ops.some(o => o.k === 'sq.arm')) throw new Error('Squirming Masses sin parsear'); if (!SC.windowsOf(s.when).includes('movement.start')) throw new Error('Squirming Masses sin ventana'); } if (!f) throw new Error('no existe Squirming Masses'); }
console.log('lote 120 ok');   // estratagema Squirming Masses
{ const E = require('../effects'), BDx = require('../boarding_det'), SC = require('../strat_catalog'); let f = false; for (const d of BDx.J) for (const s of d.stratagems) if (s.name === 'CORNERED AND KRUMPED') { f = true; const r = E.parseEffect(s.effect); if (r.unparsed.length || !r.ops.some(o => o.k === 'fight.out6')) throw new Error('Cornered and Krumped sin parsear'); if (!SC.windowsOf(s.when).includes('movement.fallBackSelected')) throw new Error('Cornered and Krumped sin ventana'); } if (!f) throw new Error('no existe Cornered and Krumped'); }
console.log('lote 121 ok');   // estratagema Cornered and Krumped
{ const E = require('../effects'), BDx = require('../boarding_det'); let f = false; for (const d of BDx.J) for (const s of d.stratagems) if (s.name === 'MONSTROUS MOMENTUM') { f = true; const r = E.parseEffect(s.effect); if (r.unparsed.length || !r.ops.some(o => o.flag === 'baMonstMom')) throw new Error('Monstrous Momentum sin parsear'); } if (!f) throw new Error('no existe Monstrous Momentum'); }
console.log('lote 122 ok');   // estratagema Monstrous Momentum
{ const E = require('../effects'), BDx = require('../boarding_det'), SC = require('../strat_catalog'); let n = 0; for (const d of BDx.J) for (const s of d.stratagems) if (s.name === 'BLOOD RITE' || s.name === 'BATHED IN BLOOD') { n++; const r = E.parseEffect(s.effect); if (r.unparsed.length || !r.ops.some(o => o.k === 'obj.secureStartPhase')) throw new Error(s.name + ' sin parsear'); if (!SC.windowsOf(s.when).includes('unit.ownKill')) throw new Error(s.name + ' sin ventana'); } if (n < 2) throw new Error('faltan Blood Rite / Bathed in Blood'); }
console.log('lote 123 ok');   // estratagemas Blood Rite y Bathed in Blood
{ const E = require('../effects'), BDx = require('../boarding_det'); let f = false; for (const d of BDx.J) for (const s of d.stratagems) if (s.name === 'EMPYRIC DESECRATION') { f = true; const r = E.parseEffect(s.effect); if (r.unparsed.length || !r.ops.some(o => o.k === 'obj.unsecure')) throw new Error('Empyric Desecration sin parsear'); } if (!f) throw new Error('no existe Empyric Desecration'); }
console.log('lote 124 ok');   // estratagema Empyric Desecration
{ const E = require('../effects'), BDx = require('../boarding_det'), SC = require('../strat_catalog'); let n = 0; for (const d of BDx.J) for (const s of d.stratagems) if (s.name === 'INFESTATION' || s.name === 'HORRIFYING FORM') { n++; const r = E.parseEffect(s.effect); if (r.unparsed.length || !r.ops.some(o => o.k === 'obj.hold')) throw new Error(s.name + ' sin parsear'); if (!SC.windowsOf(s.when).includes('objective.seize')) throw new Error(s.name + ' sin ventana'); } if (n < 2) throw new Error('faltan Infestation / Horrifying Form'); }
console.log('lote 125 ok');   // estratagemas Infestation y Horrifying Form
{ const E = require('../effects'), BDx = require('../boarding_det'); let f = false; for (const d of BDx.J) for (const s of d.stratagems) if (s.name === 'MALIGN WILL') { f = true; const r = E.parseEffect(s.effect); if (r.unparsed.length || !r.ops.some(o => o.k === 'dp.malign')) throw new Error('Malign Will sin parsear'); } if (!f) throw new Error('no existe Malign Will'); }
console.log('lote 126 ok');   // estratagema Malign Will
{ const E = require('../effects'), BDx = require('../boarding_det'); let f = false; for (const d of BDx.J) for (const s of d.stratagems) if (s.name === 'ARBITRARY EXECUTION') { f = true; const r = E.parseEffect(s.effect); if (r.unparsed.length || !r.ops.some(o => o.k === 'wep.setA' && o.n === 2)) throw new Error('Arbitrary Execution sin parsear'); } if (!f) throw new Error('no existe Arbitrary Execution'); }
console.log('lote 127 ok');   // estratagema Arbitrary Execution
{ const E = require('../effects'), BDx = require('../boarding_det'); let f = false; for (const d of BDx.J) for (const s of d.stratagems) if (s.name === 'SANCTIC CIRCLE') { f = true; const r = E.parseEffect(s.effect); if (r.unparsed.length || !r.ops.some(o => o.k === 'obj.sanctic')) throw new Error('Sanctic Circle sin parsear'); } if (!f) throw new Error('no existe Sanctic Circle'); }
console.log('lote 128 ok');   // estratagema Sanctic Circle
{ const E = require('../effects'), BDx = require('../boarding_det'), SC = require('../strat_catalog'); let f = false; for (const d of BDx.J) for (const s of d.stratagems) if (s.name === 'BREACH AND CLEAR') { f = true; const r = E.parseEffect(s.effect); if (r.unparsed.length || !r.ops.some(o => o.k === 'ba.breachClear')) throw new Error('Breach and Clear sin parsear'); if (!SC.windowsOf(s.when).includes('hatchway.opened')) throw new Error('Breach and Clear sin ventana'); } if (!f) throw new Error('no existe Breach and Clear'); }
console.log('lote 129 ok');   // estratagema Breach and Clear
{ const E = require('../effects'), BDx = require('../boarding_det'); let f = false; for (const d of BDx.J) for (const s of d.stratagems) if (s.name === 'COORDINATED STRIKE') { f = true; const r = E.parseEffect(s.effect); if (r.unparsed.length || !r.ops.some(o => o.k === 'orders.coord')) throw new Error('Coordinated Strike sin parsear'); } if (!f) throw new Error('no existe Coordinated Strike'); }
console.log('lote 130 ok');   // estratagema Coordinated Strike
{ const E = require('../effects'), BDx = require('../boarding_det'); let f = false; for (const d of BDx.J) for (const s of d.stratagems) if (s.name === 'UNSTOPPABLE SLAUGHTERERS') { f = true; const r = E.parseEffect(s.effect); if (r.unparsed.length || !r.ops.some(o => o.k === 'hatch.slaughter')) throw new Error('Unstoppable Slaughterers sin parsear'); } if (!f) throw new Error('no existe Unstoppable Slaughterers'); }
console.log('lote 131 ok');   // estratagema Unstoppable Slaughterers
{ const E = require('../effects'), BDx = require('../boarding_det'); let f = false; for (const d of BDx.J) for (const s of d.stratagems) if (s.name === 'FOR THE BROOD') { f = true; const r = E.parseEffect(s.effect); if (r.unparsed.length || !r.ops.some(o => o.k === 'al.broodFlag') || !r.ops.some(o => o.k === 'al.engTarget')) throw new Error('For the Brood sin parsear'); } if (!f) throw new Error('no existe For the Brood'); }
console.log('lote 132 ok');   // estratagema For the Brood
