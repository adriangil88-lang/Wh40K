// Machine Wrath (tirada de Deadly Demise antes del desembarco, 6 → movimiento) + Ceramite Sledgehammer + Focused Hatred (ops)
const assert = require('assert'), R = require('../roster'), { Game, U, strat } = require('../index'), db = R.loadDB();
(async () => { try {
  const C = require('../strat_catalog'), S = require('../stratagems_11e.json'), E = require('../effects');
  const D = C.toDef(S.find(s => s.name === 'Machine Wrath'));
  assert.deepStrictEqual(D.windows, ['transport.ddSix']);
  const lr = R.makeUnit(db, 'LAND RAIDER', { owner: 0, count: 1 }); lr.keywords.push('HEAVY TRANSPORT'); lr.location = 'battlefield'; lr.models[0].x = 20; lr.models[0].y = 20; lr.models[0].deadlyDemise = 'D6';
  const foe = R.makeUnit(db, 'INTERCESSOR SQUAD', { owner: 1, count: 5 }); foe.location = 'battlefield'; U.alive(foe).forEach((m, i) => { m.x = 30; m.y = 20 + i * 1.3; });
  const g = new Game({ units: [lr, foe], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 3, stratagems: [D] }); g.notify = async () => {}; g.ask = async (k, p, pl, d) => d();
  assert.deepStrictEqual(D.targets(g, 0, { unit: lr, allowDead: true, active: 1 }), [], 'sin 6 no hay objetivo');
  assert.deepStrictEqual(D.targets(g, 0, { unit: lr, allowDead: true, active: 1, ddSix: true }), [lr], 'con 6 sí');
  // los ops del efecto
  const r = E.parseEffect(S.find(s => s.name === 'Machine Wrath').effect); assert(!(r.unparsed || []).length, 'Machine Wrath parseado');
  assert(r.ops.some(o => o.k === 'move' && o.revive) && r.ops.some(o => o.k === 'unit.mtm' && o.autoDesp), 'ops');
  for (const n of ['Ceramite Sledgehammer', 'Focused Hatred']) { const x = E.parseEffect(S.find(s => s.name === n).effect); assert(!(x.unparsed || []).length, n); assert(x.ops.some(o => o.k === 'unit.mtm'), n + ' mtm'); }
  // integración: el transporte destruido con un 6 se mueve ANTES de resolver Deadly Demise
  const g2 = new Game({ units: [lr, foe], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 3, stratagems: [...strat.core, D] }); g2.notify = async () => {}; g2.players[0].cp = 3; g2.players[0].detachment = 'Armoured Speartip'; g2.players[0].detFaction = 'Space Marines';
  g2.dice.d6 = () => 6; g2.dice.expr = (e) => 3; let seenAlive = null, moved = false;
  g2.ask = async (k, p, pl, d) => k === 'useStratagem' ? { name: 'MACHINE WRATH', target: lr } : d();
  g2.runMove = async (u, p, kind, spec) => { moved = true; seenAlive = U.alive(u).length; return true; };
  lr.models[0].destroyed = true; lr.models[0].wounds = 0; g2.destroyedNow.push({ m: lr.models[0] });
  await g2.flushDestroyed();
  assert(moved, 'se movió'); assert.strictEqual(seenAlive, 1, 'el modelo cuenta como presente durante el movimiento'); assert(lr.models[0].destroyed, 'sigue destruido después');
  console.log('machine wrath OK');
} catch (e) { console.error('FALLA', e.stack || e.message); process.exit(1); } })();
// Ceramite Sledgehammer: el terreno se conserva al añadir «atravesar modelos enemigos» para un HEAVY TRANSPORT
(async () => { try {
  const R2 = require('../roster'), { Game: G2, U: U2 } = require('../index'), E = require('../effects'), S = require('../stratagems_11e.json'), db2 = R2.loadDB();
  const lr = R2.makeUnit(db2, 'LAND RAIDER', { owner: 0, count: 1 }); lr.keywords.push('HEAVY TRANSPORT'); lr.location = 'battlefield';
  const g = new G2({ units: [lr], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 3, stratagems: [] });
  const r = E.parseEffect(S.find(s => s.name === 'Ceramite Sledgehammer').effect); const eff = { ops: r.ops.map(o => ({ ...o })), target: lr, player: 0, stratagem: 'x', undo: [] }; (g.activeEffects ||= []).push(eff); E.applyOps(g, eff);
  assert(lr.flags.mtm.terrain === true && lr.flags.mtm.models === true && lr.flags.mtm.autoDesp, 'terreno + modelos + escape desesperado');
  console.log('sledgehammer OK');
} catch (e) { console.error('FALLA', e.stack || e.message); process.exit(1); } })();
