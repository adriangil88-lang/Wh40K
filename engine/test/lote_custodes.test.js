// Lote custodes: Vigilance Eternal, Unceasing Onslaught, Earning Of A Name, Duty Unto Death, Electroexorcist, Honoured Interred, Unleash The Lions, Psy-Chaff, Slayer, Gilded Champion / Superhuman Reserves
const assert = require('assert'), R = require('../roster'), { Game, U, strat } = require('../index'), db = R.loadDB(), E = require('../effects'), S = require('../stratagems_11e.json'), C = require('../strat_catalog');
const mk = (o, n, c, x, y) => { const u = R.makeUnit(db, n, { owner: o, count: c }); u.location = 'battlefield'; U.alive(u).forEach((m, i) => { m.x = x + (i % 5) * 1.3; m.y = y + Math.floor(i / 5) * 1.3; }); return u; };
const st = (n, d) => S.find(s => s.name === n && (!d || s.detachment === d));
const apply = async (g, n, target, ctx, d) => { const r = E.parseEffect(st(n, d).effect); assert(!(r.unparsed || []).length, n + ' sin parsear: ' + (r.unparsed || []).join('|')); const eff = { ctx, ops: r.ops.map(o => ({ ...o })), target, player: target.owner, stratagem: n, duration: r.duration, undo: [] }; (g.activeEffects ||= []).push(eff); E.applyOps(g, eff); await E.applyAsync(g, eff); return eff; };
(async () => { try {
  const cap = mk(0, 'SHIELD-CAPTAIN', 1, 10, 10), guard = mk(0, 'CUSTODIAN GUARD', 5, 10, 14), foe = mk(1, 'INTERCESSOR SQUAD', 5, 30, 10), lions = mk(0, 'CUSTODIAN GUARD', 4, 10, 22);
  const g = new Game({ units: [cap, guard, foe, lions], scenario: { areas: [], objectives: [{ id: 'o1', x: 10, y: 14, controller: 0 }], board: { w: 60, h: 44 } }, seed: 3, stratagems: strat.core }); g.notify = async () => {}; g.ask = async (k, p, pl, d) => d();
  // Vigilance Eternal: securedTurn
  await apply(g, 'Vigilance Eternal', guard, { unit: guard }); assert.strictEqual(g.scenario.objectives[0].securedTurn, 0, 'Vigilance Eternal: asegurado por turno');
  // Unceasing Onslaught: ASSAULT a distancia
  const eu = await apply(g, 'Unceasing Onslaught', guard, { unit: guard }); assert(eu.ops.some(o => o.k === 'atk.abil' && o.abil === 'ASSAULT'), 'assault');
  // Electroexorcist
  await apply(g, 'Electroexorcist Saturation', guard, { unit: guard }); assert(E.effectsOn(g, guard, 'wep.setA').some(o => o.n === 'D3+3'), 'D3+3 ataques');
  // Duty Unto Death (Auric): CHARACTER +1
  await apply(g, 'Duty Unto Death', cap, { unit: cap }, 'Auric Champions'); assert.strictEqual(cap.flags.lingerOnDeath, 3); assert.strictEqual(cap.flags.lingerBonusFn(cap.models[0]), 1, '+1 por modelo CHARACTER');
  // Unleash The Lions
  const n0 = g.units.length; await apply(g, 'Unleash The Lions', lions, { unit: lions }, 'Lions of the Emperor'); assert.strictEqual(g.units.length, n0 + 3, 'cuatro unidades de un modelo'); assert(g.units.filter(x => x.owner === 0 && x.name === 'CUSTODIAN GUARD' && U.alive(x).length === 1).length >= 4);
  // Honoured Interred: aura de re-roll 1 en impactos
  const dr = mk(0, 'VENERABLE CONTEMPTOR DREADNOUGHT', 1, 12, 16); g.units.push(dr); const ei = await apply(g, 'Honoured Interred', dr, { unit: dr }); assert(g.activeEffects.some(e => e.stratagem === 'Honoured Interred' && e.target === guard && e.ops.some(o => o.k === 'atk.rr')), 'aura sobre Custodes cercanos');
  // Psy-Chaff Volley
  const ps = await apply(g, 'Psy-Chaff Volley', guard, { unit: guard, attacker: guard }); // sin selección previa: no revienta
  // Registro Once per battle
  const sh = cap; const o = g.opbOf(sh, 'Vengeful Surge'); assert(o && o.scope === 'unit', 'etiqueta Once per battle, per unit');
  assert(g.opbAvail(o.key)); await g.opbUse(o); assert(!g.opbAvail(o.key), 'agotada'); g.opbGrantExtra(o.key); g.phase = 'otra'; assert(g.opbAvail(o.key), 'un uso adicional en otra fase'); await g.opbUse(o); assert(!g.opbAvail(o.key), 'de nuevo agotada');
  // Gilded Champion: objetivo = el modelo CHARACTER con la habilidad por unidad usada
  const GD = C.toDef(st('Gilded Champion')); assert.deepStrictEqual(GD.windows, ['ability.usedOnce']);
  const o2 = g.opbOf(sh, 'Vengeful Surge'); assert.deepStrictEqual(GD.targets(g, 0, { unit: cap, opb: o2, active: 0 }), [cap]); assert.deepStrictEqual(GD.targets(g, 0, { unit: guard, opb: o2, active: 0 }), [], 'no CHARACTER');
  const SR = C.toDef(st('Superhuman Reserves')); g.players[0].warlordUnit = cap; assert.deepStrictEqual(SR.targets(g, 0, { unit: cap, opb: o2, active: 0 }), [cap]); g.players[0].warlordUnit = guard; assert.deepStrictEqual(SR.targets(g, 0, { unit: cap, opb: o2, active: 0 }), [], 'solo el WARLORD');
  // Earning Of A Name / Slayer Of Champions / Victory Before Death: parseo + efecto
  const ee = await apply(g, 'Earning Of A Name', cap, { unit: cap }); assert(ee.ops.filter(o => o.k === 'atk.rr').length === 2 && ee.ops[0].cond.modelKw[0] === 'CHARACTER');
  assert(E.condOk(g, ee.ops[0].cond, foe /* sin MONSTER/VEHICLE */, cap.models[0], null, cap) === false, 'contra INFANTRY no se aplica');
  const veh = mk(1, 'LAND RAIDER', 1, 40, 10); assert(E.condOk(g, ee.ops[0].cond, veh, cap.models[0], null, cap) === true, 'contra VEHICLE sí'); assert(E.condOk(g, ee.ops[0].cond, veh, guard.models[0], null, guard) === false, 'un modelo no CHARACTER no');
  g.assemblageTarget = { 0: foe }; foe.models.forEach(m => { m.destroyed = true; m.killedByAtk = { attackerUnit: cap }; }); const SL = C.toDef(st('Slayer Of Champions')); assert.deepStrictEqual(SL.windows, ['unit.destroyed']);
  assert.deepStrictEqual(SL.targets(g, 0, { unit: foe, allowDead: true, active: 0 }), [cap], 'el CHARACTER que destruyó la unidad elegida');
  const cp0 = g.players[0].cp; g.units.push(veh); g.ask = async (k, p, pl, d) => k === 'selectEnemyUnit' ? veh : d(); const sl = await apply(g, 'Slayer Of Champions', cap, { unit: foe }); assert.strictEqual(sl.selected, veh, 'unidad enemiga seleccionada'); assert(g.activeEffects.some(e => e.stratagem === 'Slayer Of Champions' && e.target === cap && e.selected === veh && e.ops[0].stat === 'to wound' && e.duration === 'nextCommand'), 'efecto hijo +1 a herir hasta la próxima Command');
  const VB = E.parseEffect(st('Victory Before Death').effect); assert(!(VB.unparsed || []).length && VB.ops.some(o => o.k === 'objFilter' && o.wasControlling) && VB.ops.some(o => o.k === 'objFilter' && o.noEnemy && o.exclKw === 'AIRCRAFT'), 'Victory Before Death');
  console.log('custodes OK');
} catch (e) { console.error('FALLA', e.stack || e.message); process.exit(1); } })();
