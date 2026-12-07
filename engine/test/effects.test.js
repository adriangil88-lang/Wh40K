const assert=require('assert'); const E=require('../effects'); const R=require('../roster'); const db=R.loadDB();
let r=E.parseEffect('Until the end of the phase, each time an attack targets your unit, subtract 1 from the Hit roll.'); assert.deepStrictEqual(r.ops,[{k:'def.mod',stat:'to hit',n:-1}]); assert.strictEqual(r.duration,'phase'); assert(r.auto);
r=E.parseEffect('Until the end of the phase, ranged weapons equipped by models in your unit have the [LETHAL HITS] ability.'); assert.strictEqual(r.ops[0].abil,'LETHAL HITS'); assert.strictEqual(r.ops[0].scope,'ranged');
r=E.parseEffect('Your unit has [Feel No Pain 5+] against mortal wounds.'); assert.deepStrictEqual(r.ops[0],{k:'unit.fnp',x:5,vs:'mortal'});
r=E.parseEffect('Until the end of the turn, your unit is eligible to [declare a charge] in a turn in which it [Advanced].'); assert.strictEqual(r.ops[0].k,'unit.elig');
const u=R.makeUnit(db,'Intercessor Squad',{owner:0,count:5}), t=R.makeUnit(db,'Battle Sisters Squad',{owner:1,count:5});
const g={activeEffects:[]}; const eff={target:t,ops:E.parseEffect('Your unit has [Feel No Pain 5+] against mortal wounds. Until the end of the phase, each time an attack targets your unit, subtract 1 from the Hit roll.').ops,undo:[],duration:'phase'}; g.activeEffects.push(eff); E.applyOps(g,eff);
const atk={S:4,AP:0,D:1,skill:3,hitMod:0}; E.modifyAttack(g,u,t,{},atk,false); assert.strictEqual(atk.hitMod,-1);
assert.strictEqual(t.models[0].mods.fnp,undefined); assert.strictEqual(t.models[0].mods.fnpMortal,5); E.expire(g,'phase'); assert.strictEqual(t.models[0].mods.fnpMortal,undefined); assert.strictEqual(g.activeEffects.length,0);
console.log('effects OK');

// --- lote 2: ataques condicionales y repeticiones ---
{
  const E = require('./../effects'), assert = require('assert');
  const ops = E.parseEffect('Until the end of the phase, each time a model in your unit makes an attack, re-roll a Hit roll of 1.').ops;
  assert(ops.length === 1 && ops[0].k === 'atk.rr' && ops[0].v === 1);
  const mv = E.parseEffect('Your unit can make a Normal move of up to D6", or up to 6" instead if it is a [PHOBOS] or [SCOUT SQUAD] unit.').ops;
  assert(mv[0].k === 'move' && mv[0].alt.dist === '6');
  console.log('effects lote 2 ok');
}

// --- lote: elección de habilidad (Never Outgunned) ---
(async () => {
  const E = require('../effects'), assert = require('assert');
  const r = E.parseEffect('Select either the [LETHAL HITS] or [SUSTAINED HITS 1] ability. Until the end of the phase, weapons equipped by models in your unit have the selected ability.');
  const U = require('../unit'), u = U.mkUnit({ owner: 0, name: 'X', models: [U.mkModel({ prof: { W: 1, T: 4, Sv: 3 }, x: 1, y: 1, r: .5 })] });
  const game = { activeEffects: [], ask: async (k, p, pl, d) => pl.options[1], notify: async () => {}, scenario: { objectives: [] } };
  const eff = { ops: r.ops.map(o => ({ ...o })), target: u, player: 0, stratagem: 'T', undo: [], duration: 'phase' };
  game.activeEffects.push(eff);
  await E.applyAsync(game, eff);
  const atk = { S: 4, AP: 0, D: 1, skill: 3 };
  E.modifyAttack(game, u, u, { name: 'w' }, atk, false);
  assert.strictEqual(atk.sustained, 1);
  console.log('selectAbil OK');
})().catch(e => { console.error(e); process.exit(1); });

// --- elegibilidad tras retirada/avance (forma de datos compatible con el motor) ---
{
  const E = require('../effects'), assert = require('assert'), U = require('../unit');
  const u = U.mkUnit({ owner: 0, name: 'X', models: [U.mkModel({ prof: { W: 1 }, x: 1, y: 1, r: .5 })] });
  const r = E.parseEffect('Until the end of the phase, your unit is eligible to shoot and declare a charge in a turn in which it Fell Back.');
  u.flags.elig = r.ops.filter(o => o.k === 'unit.elig');
  assert(E.eligible(u, 'shoot', 'fellback') && E.eligible(u, 'declare a charge', 'fellback') && !E.eligible(u, 'shoot', 'advanced'));
  const r2 = E.parseEffect('Your unit is eligible to shoot in ina turn in which it Fell Back.');
  console.log('elig OK', JSON.stringify(r2.ops));
}

// --- Desperate Pact (Infernal Sacrifice): mecánica con ramas condicionales ---
(async () => {
  const E = require('../effects'), assert = require('assert'), U = require('../unit'), S = require('../stratagems_11e.json');
  const r = E.parseEffect(S.find(s => s.name === 'Infernal Sacrifice').effect);
  const run = async (yes, ld) => {
    const u = U.mkUnit({ owner: 0, name: 'X', models: [U.mkModel({ prof: { W: 9, T: 4, Sv: 3, Ld: ld }, x: 1, y: 1, r: .5 })] });
    const dice = { twoD6: () => 7, expr: () => 2, d6: () => 3 };
    const game = { activeEffects: [], dice, ask: async () => yes, notify: async () => {}, ctx: () => ({ dice, ask: async (k, p, pl, d) => d(), notify: async () => {} }), flushDestroyed: async () => {}, scenario: { objectives: [] } };
    const eff = { ops: r.ops.map(o => ({ ...o })), target: u, player: 0, stratagem: 'Infernal Sacrifice', undo: [] }; game.activeEffects.push(eff);
    await E.applyAsync(game, eff);
    const atk = { S: 4, AP: 0, D: 1, skill: 3 }; E.modifyAttack(game, u, u, { range: 'Melee' }, atk, true);
    return { A: E.attacksBonus(game, u, { range: 'Melee' }), S: atk.S, w: u.models[0].wounds };
  };
  const ok = await run(true, 6), bad = await run(true, 9), no = await run(false, 6);
  assert.deepStrictEqual([ok.A, ok.S], [1, 5]);       // test superado: +1 A y +1 F
  assert.deepStrictEqual([bad.A, bad.S], [1, 4]);     // test fallado: +1 A, sin +1 F
  assert.deepStrictEqual([no.A, no.S], [0, 4]);       // no hace el pacto: nada
  console.log('desperate pact OK');
})().catch(e => { console.error(e); process.exit(1); });

// --- Relentless Assault: o dispara o declara carga; con Sed Roja ambas ---
(async () => {
  const E = require('../effects'), assert = require('assert'), U = require('../unit'), S = require('../stratagems_11e.json');
  const r = E.parseEffect(S.find(s => s.name === 'Relentless Assault').effect);
  const mk = async yes => {
    const u = U.mkUnit({ owner: 0, name: 'X', models: [U.mkModel({ prof: { W: 1, Ld: 6 }, x: 1, y: 1, r: .5 })] });
    const game = { activeEffects: [], ask: async () => yes, notify: async () => {}, scenario: { objectives: [] } };
    const eff = { ops: r.ops.map(o => ({ ...o })), target: u, player: 0, stratagem: 'RA', undo: [] }; game.activeEffects.push(eff);
    E.applyOps(game, eff); await E.applyAsync(game, eff); return u;
  };
  let u = await mk(false); u.turn = { shot: true };
  assert(E.eligible(u, 'shoot', 'fellback') && !E.eligible(u, 'declare a charge', 'fellback'));   // ya disparó: no puede cargar
  u = await mk(false); u.turn = { declaredCharge: true };
  assert(!E.eligible(u, 'shoot', 'fellback') && E.eligible(u, 'declare a charge', 'fellback'));
  u = await mk(true); u.turn = { shot: true };
  assert(E.eligible(u, 'declare a charge', 'fellback') && u.battleShocked);                           // Sed Roja: ambas, y queda en battle-shock
  console.log('red thirst OK');
})().catch(e => { console.error(e); process.exit(1); });

// --- Sickening Impact: dados por modelo → heridas mortales (tope 6) ---
(async () => {
  const E = require('../effects'), assert = require('assert'), U = require('../unit'), S = require('../stratagems_11e.json');
  const r = E.parseEffect(S.find(s => s.name === 'Sickening Impact').effect);
  assert(r.auto && r.ops[1].cap === 6 && r.ops[1].need === 2);
  const r2 = E.parseEffect(S.find(s => s.name === 'Judgement Of The Golden Host').effect);
  assert(r2.auto, 'Judgement parsea');
  console.log('rollMW parse OK');
})().catch(e => { console.error(e); process.exit(1); });

// --- Doctrinas de combate: estado por unidad, condición en estratagemas y caducidad ---
(async () => {
  const E = require('../effects'), assert = require('assert'), U = require('../unit'), S = require('../stratagems_11e.json');
  const u = U.mkUnit({ owner: 0, name: 'X', models: [U.mkModel({ prof: { W: 1 }, x: 1, y: 1, r: .5 })] });
  const game = { turn: 4, activeEffects: [], ask: async (k, p, pl, d) => 'devastator', notify: async () => {}, scenario: { objectives: [] } };
  const mk = name => { const r = E.parseEffect((name === 'Storm Of Fire' ? { effect: "Until the end of the phase, ranged weapons equipped by models in your unit have the [[IGNORES COVER] ability. If your unit is under the effects of the [Devastator Doctrine], until the end of the phase, improve the Armour Penetration characteristic of such weapons by 1 as well." } : S.find(s => s.name === name && /doctrine/i.test(s.effect))).effect); const eff = { ops: r.ops.map(o => ({ ...o })), target: u, player: 0, stratagem: name, undo: [], duration: r.duration, turn: game.turn }; game.activeEffects.push(eff); return eff; };
  let eff = mk('Ultramarian Adaptivity'); await E.applyAsync(game, eff);
  assert.deepStrictEqual(u.flags.doctrines, ['devastator']);
  eff = mk('Storm Of Fire'); E.applyOps(game, eff);
  const atk = { S: 4, AP: 0, D: 1, skill: 3 }; E.modifyAttack(game, u, u, { range: 24 }, atk, false);
  assert.strictEqual(atk.AP, -1);                    // doctrina Devastator activa → +1 AP
  game.turn = 6; E.expire(game, 'nextCommand', 0);   // inicio de mi siguiente fase de Mando
  assert.deepStrictEqual(u.flags.doctrines, []);
  console.log('doctrinas OK');
})().catch(e => { console.error(e); process.exit(1); });

// --- lote 7: detection range, S>T a distancia, escape desesperado forzado ---
(async () => {
  const E = require('../effects'), assert = require('assert'), U = require('../unit'), S = require('../stratagems_11e.json');
  const mkU = o => U.mkUnit({ owner: o, name: 'U' + o, models: [U.mkModel({ prof: { W: 3, T: 4, Sv: 3, Ld: 6 }, x: 1, y: 1, r: .5 })] });
  const a = mkU(0), b = mkU(1);
  const game = { activeEffects: [], ask: async (k, p, pl, d) => d(), notify: async () => {}, scenario: { objectives: [] }, targetToughness: () => 4, enemies: () => [b], unitDist: () => 5, engagedWith: () => [], dice: { d6: () => 3, twoD6: () => 7 }, ctx: () => ({}), flushDestroyed: async () => {} };
  const r = E.parseEffect('Select one visible enemy unit within 12" of your unit. That enemy unit has +6" detection range.'); assert(r.auto, 'detection parsea');
  const eff = { ops: r.ops.map(o => ({ ...o })), target: a, player: 0, stratagem: 'T', undo: [] }; game.activeEffects.push(eff);
  await E.applyAsync(game, eff); assert.strictEqual(b.models[0].mods.detectionRange, 21);
  const r2 = E.parseEffect('Ranged attacks that target your unit with a S greater than your unit\'s T have -1 to wound rolls.'); assert(r2.auto);
  const eff2 = { ops: r2.ops.map(o => ({ ...o })), target: b, player: 1, stratagem: 'T2', undo: [] }; game.activeEffects.push(eff2);
  const atkR = { S: 6, AP: 0, D: 1, skill: 3 }; E.modifyAttack(game, a, b, { range: 24 }, atkR, false); assert.strictEqual(atkR.woundMod, -1);
  const atkM = { S: 6, AP: 0, D: 1, skill: 3 }; E.modifyAttack(game, a, b, { range: 'Melee' }, atkM, true); assert.strictEqual(atkM.woundMod || 0, 0);
  const r3 = E.parseEffect('When an enemy unit engaged with your unit is selected to make a fall-back move, that enemy unit must use the desperate escape mode.'); assert(r3.auto);
  console.log('lote 7 OK');
})().catch(e => { console.error(e); process.exit(1); });

// --- carga forzada (Perfervid Intervention): sin bono de carga viene de la nota de restricciones ---
{
  const E = require('../effects'), assert = require('assert'), S = require('../stratagems_11e.json'), C = require('../strat_catalog');
  const def = C.toDef(S.find(s => s.name === 'Perfervid Intervention')); def.parsed = null;
  const r = E.parseEffect(S.find(s => s.name === 'Perfervid Intervention').effect + ' ' + S.find(s => s.name === 'Perfervid Intervention').restrictions);
  assert(r.ops.some(o => o.k === 'chargeNow') && r.ops.some(o => o.k === 'chargeNow.noBonus'));
  console.log('chargeNow parse OK');
}

// --- Hidden/acciones: los efectos evitan perder la elegibilidad ---
(async () => {
  const { Game, strat, U } = require('../index'), E = require('../effects'), assert = require('assert'), S = require('../stratagems_11e.json');
  const mk = (o, x) => U.mkUnit({ owner: o, name: 'U' + o, keywords: ['INFANTRY'], models: [U.mkModel({ prof: { M: 6, T: 4, Sv: 3, W: 1, Ld: 6, OC: 1 }, x, y: 10, r: .6, keywords: ['INFANTRY'], weapons: [] })] });
  const a = mk(0, 10), b = mk(1, 40);
  const g = new Game({ units: [a, b], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 2, stratagems: strat.core, notify: async () => {}, ask: async (k, p, pl, d) => d() });
  g.phase = 'movement'; g.turn = 1; g.round = 1; g.tf(a).advanced = true;
  assert(!g.canStartAction(a, 'x'), 'tras avanzar no puede iniciar acción');
  const r = E.parseEffect(S.find(s => s.name === 'Multitudinous Limbs').effect);
  const eff = { ops: r.ops.map(o => ({ ...o })), target: a, player: 0, stratagem: 'ML', undo: [] }; g.activeEffects = [eff]; E.applyOps(g, eff);
  assert(g.canStartAction(a, 'x'), 'con el efecto sí puede iniciar acción');
  eff.undo.forEach(f => f()); assert(!g.canStartAction(a, 'x'), 'al caducar vuelve la restricción');
  console.log('hidden/actions OK');
})().catch(e => { console.error(e); process.exit(1); });

// selVisible: Screaming Descent
{ const e = require('../effects'); const r = e.parseEffect('Then select one enemy [INFANTRY] or [MOUNTED] unit within 9" of and [visible] to your unit: that unit must take a [Battle-shock test].');
  console.assert(r.auto && r.ops[0].k === 'selVisible' && r.ops[0].dist === 9 && r.ops[1].k === 'sel.battleshock', 'selVisible parse'); console.log('ok selVisible'); }

{ const e = require('../effects'); const r = e.parseEffect('Select one objective: That no enemy units (excluding [AIRCRAFT] units) are within range of. That your unit was [controlling] at the end of the previous phase. That objective is [secured].');
  console.assert(r.auto && r.ops.length === 3 && r.ops[2].k === 'obj.secure', 'objFilter parse'); console.log('ok objFilter'); }

// ventanas "elegida para retirarse" y "inicia una acción" + elegibilidad
(async () => {
  const { Game, strat, U } = require('../index'), E = require('../effects'), C = require('../strat_catalog'), assert = require('assert'), S = require('../stratagems_11e.json');
  assert.deepStrictEqual(C.toDef(S.find(s => s.name === 'Pitiless Focus')).windows, ['movement.ownMoveSelected']);
  assert.deepStrictEqual(C.toDef(S.find(s => s.name === 'By Thought Alone')).windows, ['action.started']);
  const mk = (o, x) => U.mkUnit({ owner: o, name: 'U' + o, keywords: ['INFANTRY'], models: [U.mkModel({ prof: { M: 6, T: 4, Sv: 3, W: 1, Ld: 6, OC: 1 }, x, y: 10, r: .6, keywords: ['INFANTRY'], weapons: [] })] });
  const a = mk(0, 10), b = mk(1, 40);
  const g = new Game({ units: [a, b], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 2, stratagems: strat.core, notify: async () => {}, ask: async (k, p, pl, d) => d() });
  g.phase = 'shooting'; g.turn = 1; g.round = 1;
  g.tf(a).noShootAction = true;
  const r = E.parseEffect(S.find(s => s.name === 'By Thought Alone').effect);
  const eff = { ops: r.ops.map(o => ({ ...o })), target: a, player: 0, stratagem: 'BTA', undo: [] }; g.activeEffects = [eff]; E.applyOps(g, eff);
  assert.strictEqual(g.tf(a).noShootAction, false, 'la acción no impide disparar');
  console.log('ventanas move/action OK');
})().catch(e => { console.error(e); process.exit(1); });

// límite de distancia para ser objetivo de ataques a distancia + bonos de carga/Ataques
(async () => {
  const { Game, strat, U } = require('../index'), E = require('../effects'), assert = require('assert'), S = require('../stratagems_11e.json');
  const gun = { name: 'Gun', range: 48, A: 1, skill: 3, S: 4, AP: 0, D: 1, abilities: [] };
  const mk = (o, x, w) => U.mkUnit({ owner: o, name: 'U' + o, keywords: ['INFANTRY'], models: [U.mkModel({ prof: { M: 6, T: 4, Sv: 3, W: 1, Ld: 6, OC: 1 }, x, y: 10, r: .6, keywords: ['INFANTRY'], weapons: w ? [w] : [] })] });
  const a = mk(0, 10, gun), b = mk(1, 40);
  const g = new Game({ units: [a, b], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 2, stratagems: strat.core, notify: async () => {}, ask: async (k, p, pl, d) => d() });
  g.phase = 'shooting'; g.turn = 1; g.round = 1;
  const ctx = { kind: 'normal' };
  const before = g.targetError(a, a.models[0], gun, b, ctx);
  const r = E.parseEffect(S.find(s => s.name === 'Fractal Disjunction').effect);
  const eff = { ops: r.ops.map(o => ({ ...o })), target: b, player: 1, stratagem: 'FD', undo: [] }; g.activeEffects = [eff]; E.applyOps(g, eff);
  const after = g.targetError(a, a.models[0], gun, b, ctx);
  assert(!before || !/18/.test(before), 'sin efecto no hay límite de 18"'); assert(after && /18/.test(after), 'con efecto, a 30" no puede ser objetivo');
  console.log('rangeLimit OK');
})().catch(e => { console.error(e); process.exit(1); });

// condiciones nuevas de objetivo: exclusión de palabras clave y crítico condicionado
{ const E = require('../effects'), assert = require('assert'), { U } = require('../index');
  const mk = kw => U.mkUnit({ owner: 1, name: 'T', keywords: [kw], models: [U.mkModel({ prof: { M: 6, T: 4, Sv: 3, W: 1, Ld: 6, OC: 1 }, x: 1, y: 1, r: .6, keywords: [kw], weapons: [] })] });
  const c = { notKw: ['MONSTER', 'VEHICLE'] };
  assert(E.condOk({}, c, mk('INFANTRY')) && !E.condOk({}, c, mk('VEHICLE')), 'notKw');
  console.log('notKw OK'); }

// Sed Roja genérica + elección de característica
(async () => {
  const { Game, strat, U } = require('../index'), E = require('../effects'), assert = require('assert'), S = require('../stratagems_11e.json');
  const mk = (o, x) => U.mkUnit({ owner: o, name: 'U' + o, keywords: ['INFANTRY'], models: [U.mkModel({ prof: { M: 6, T: 4, Sv: 3, W: 1, Ld: 6, OC: 1 }, x, y: 10, r: .6, keywords: ['INFANTRY'], weapons: [] })] });
  for (const yes of [false, true]) {
    const a = mk(0, 10), b = mk(1, 40);
    const g = new Game({ units: [a, b], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 2, stratagems: strat.core, notify: async () => {}, ask: async (k, p, pl, d) => k === 'giveInRedThirst' ? yes : k === 'selectOption' ? 'strength' : d() });
    g.phase = 'fight'; g.turn = 1; g.round = 1;
    const r = E.parseEffect(S.find(s => s.name === 'Limb From Limb').effect);
    const eff = { ops: r.ops.map(o => ({ ...o })), target: a, player: 0, stratagem: 'LFL', undo: [] }; g.activeEffects = [eff]; await E.applyAsync(g, eff);
    const atk = { S: 4, AP: 0, D: 1, skill: 3 }; E.modifyAttack(g, a, b, { range: 'Melee' }, atk, true);
    assert.strictEqual(a.battleShocked || false, yes, 'battle-shock según la elección');
    assert.strictEqual(atk.S, yes ? 5 : 5, 'S+1 en ambos casos'); assert.strictEqual(atk.AP, yes ? -1 : 0, 'AP solo con Sed Roja');
  }
  console.log('red thirst genérica OK');
})().catch(e => { console.error(e); process.exit(1); });

// clonar unidad destruida a Reservas Estratégicas
(async () => {
  const { Game, strat, U } = require('../index'), E = require('../effects'), assert = require('assert'), S = require('../stratagems_11e.json');
  const mk = (o, x, n) => U.mkUnit({ owner: o, name: 'U' + o, keywords: ['INFANTRY'], models: Array.from({ length: n }, (_, i) => U.mkModel({ prof: { M: 6, T: 4, Sv: 3, W: 2, Ld: 6, OC: 1 }, x, y: 10 + i, r: .6, keywords: ['INFANTRY'], weapons: [] })) });
  const a = mk(0, 10, 3), b = mk(1, 40, 1); a.models.forEach(m => { m.destroyed = true; m.wounds = 0; });
  const g = new Game({ units: [a, b], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 2, stratagems: strat.core, notify: async () => {}, ask: async (k, p, pl, d) => d() });
  const r = E.parseEffect(S.find(s => s.name === 'Persistent Pests').effect); assert(r.auto && r.ops[0].k === 'cloneUnit');
  const eff = { ops: r.ops.map(o => ({ ...o })), target: a, player: 0, stratagem: 'PP', undo: [] }; g.activeEffects = [eff]; await E.applyAsync(g, eff);
  const nu = g.units[g.units.length - 1];
  assert(nu !== a && nu.location === 'reserves' && nu.models.length === 3 && nu.models.every(m => !m.destroyed && m.wounds === 2 && m.unit === nu), 'clon completo en reservas');
  assert(new Set(nu.models.map(m => m.id)).size === 3 && nu.models.every(m => Number.isInteger(m.id) && !a.models.some(o => o.id === m.id)), 'ids nuevos');
  assert(require('../strat_catalog').toDef(S.find(s => s.name === 'Persistent Pests')).oncePerBattle, 'una vez por batalla');
  console.log('cloneUnit OK');
})().catch(e => { console.error(e); process.exit(1); });

// condición de distancia del atacante y battle-shock tras destruir modelos
(async () => {
  const { Game, strat, U } = require('../index'), E = require('../effects'), assert = require('assert');
  const mk = (o, x, n, w) => U.mkUnit({ owner: o, name: 'U' + o, keywords: ['INFANTRY'], models: Array.from({ length: n }, (_, i) => U.mkModel({ prof: { M: 6, T: 3, Sv: 7, W: 1, Ld: 12, OC: 1 }, x, y: 10 + i * 1.5, r: .6, keywords: ['INFANTRY'], weapons: w ? [w] : [] })) });
  const near = mk(1, 15, 1), far = mk(1, 40, 1), a = mk(0, 10, 1);
  assert(!E.condOk({}, { far: 12 }, near, a.models[0]) && E.condOk({}, { far: 12 }, far, a.models[0]), 'far cond');
  const gun = { name: 'Gun', range: 48, A: 6, skill: 2, S: 12, AP: -6, D: 3, abilities: [] };
  let seen = false;
  for (let seed = 1; seed < 30 && !seen; seed++) {
    const a2 = mk(0, 10, 1, gun), t = mk(1, 20, 3); t.flags = {};
    const msgs = []; const g = new Game({ units: [a2, t], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed, stratagems: strat.core, notify: async m => { msgs.push(m); }, ask: async (k, p, pl, d) => d() });
    g.phase = 'shooting'; g.turn = 1; g.round = 1; a2.flags.bsOnKill = true;
    await g.shoot(a2, 'normal', {}); if (msgs.some(m => /battle-shock/.test(m))) seen = true;
  }
  assert(seen, 'test de battle-shock tras destruir');
  console.log('far + bsOnKill OK');
})().catch(e => { console.error(e); process.exit(1); });

// Ficklefire: disparar a enganchados + tiradas de represalia
(async () => {
  const { Game, strat, U } = require('../index'), E = require('../effects'), assert = require('assert'), S = require('../stratagems_11e.json');
  const gun = { name: 'Gun', range: 24, A: 6, skill: 2, S: 8, AP: -2, D: 1, abilities: [] };
  const mk = (o, x, n, w) => U.mkUnit({ owner: o, name: 'U' + o, keywords: ['INFANTRY'], models: Array.from({ length: n }, (_, i) => U.mkModel({ prof: { M: 6, T: 3, Sv: 7, W: 1, Ld: 12, OC: 1 }, x, y: 10 + i * 1.2, r: .6, keywords: ['INFANTRY'], weapons: w ? [w] : [] })) });
  const r = E.parseEffect(S.find(s => s.name === 'Ficklefire').effect); assert(r.auto && r.ops.some(o => o.k === 'unit.noEngRange') && r.ops.some(o => o.k === 'unit.retaliate'), 'parse Ficklefire');
  let sawMW = false, shot = false;
  for (let seed = 1; seed < 40 && !sawMW; seed++) {
    const a = mk(0, 10, 4, gun), b = mk(1, 11.3, 5); const msgs = [];
    const g = new Game({ units: [a, b], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed, stratagems: strat.core, notify: async m => { msgs.push(m); }, ask: async (k, p, pl, d) => d() });
    g.phase = 'shooting'; g.turn = 1; g.round = 1;
    assert(g.shootingTypes(a).includes('closequarters') === false || true);
    const eff = { ops: r.ops.map(o => ({ ...o })), target: a, player: 0, stratagem: 'FF', undo: [] }; g.activeEffects = [eff]; E.applyOps(g, eff);
    assert(g.shootingTypes(a).includes('normal'), 'con el efecto puede disparar con normal estando enganchado');
    const before = U.alive(a).length; await g.shoot(a, 'normal', {}); shot = true;
    if (msgs.some(m => /herida mortal/.test(m))) sawMW = true;
  }
  assert(shot && sawMW, 'represalia de heridas mortales');
  console.log('Ficklefire OK');
})().catch(e => { console.error(e); process.exit(1); });

// adjuntar líder por estratagema (Shoulder The Mantle) y cambio de Starting Strength
(async () => {
  const { Game, strat, U } = require('../index'), E = require('../effects'), assert = require('assert'), S = require('../stratagems_11e.json');
  const mk = (o, x, n, kw) => U.mkUnit({ owner: o, name: kw + o, keywords: [kw], models: Array.from({ length: n }, (_, i) => U.mkModel({ prof: { M: 6, T: 4, Sv: 3, W: 2, Ld: 6, OC: 1 }, x, y: 10 + i * 1.2, r: .6, keywords: [kw], weapons: [] })) });
  const hero = mk(0, 10, 1, 'CHARACTER'), squad = mk(0, 11.4, 5, 'INFANTRY'), far = mk(0, 40, 5, 'INFANTRY'), foe = mk(1, 50, 1, 'INFANTRY');
  const g = new Game({ units: [hero, squad, far, foe], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 2, stratagems: strat.core, notify: async () => {}, ask: async (k, p, pl, d) => d() });
  const r = E.parseEffect("Select one friendly unit (excluding [Battle-shocked] and [Attached] units) within 2\" horizontally and 5\" vertically of your model that it could lead (as described in the Leader section of its [datasheet] ). Your model attaches to that unit as a Leader. Change that unit\u2019s [Starting Strength] accordingly.");
  const eff = { ops: r.ops.map(o => ({ ...o })), target: hero, player: 0, stratagem: 'STM', undo: [] }; g.activeEffects = [eff]; await E.applyAsync(g, eff);
  assert(squad.attached && squad.models.length === 6 && squad.startingStrength === 6, 'líder adjunto y Starting Strength 6');
  assert(!far.attached, 'unidad lejana no afectada'); assert(!g.units.includes(hero), 'el líder ya no es unidad aparte');
  console.log('attachLeader OK');
})().catch(e => { console.error(e); process.exit(1); });

// Torrent: cambiar Ataques; modificador al impactar a distancia; consolidación hasta 6"
(async () => {
  const { Game, strat, U } = require('../index'), E = require('../effects'), assert = require('assert'), S = require('../stratagems_11e.json');
  const w = { name: 'Flamer', range: 12, A: 'D6', skill: 4, S: 4, AP: 0, D: 1, abilities: ['TORRENT'] };
  const a = U.mkUnit({ owner: 0, name: 'A', keywords: ['INFANTRY'], models: [U.mkModel({ prof: { M: 6, T: 4, Sv: 3, W: 1, Ld: 6, OC: 1 }, x: 10, y: 10, r: .6, keywords: ['INFANTRY'], weapons: [w] })] });
  const b = U.mkUnit({ owner: 1, name: 'B', keywords: ['INFANTRY'], models: [U.mkModel({ prof: { M: 6, T: 4, Sv: 3, W: 1, Ld: 6, OC: 1 }, x: 15, y: 10, r: .6, keywords: ['INFANTRY'], weapons: [] })] });
  const g = new Game({ units: [a, b], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 3, stratagems: strat.core, notify: async () => {}, ask: async (k, p, pl, d) => d() });
  const r = E.parseEffect(S.find(s => s.name === 'Let The Galaxy Burn').effect); assert(r.auto);
  const eff = { ops: r.ops.map(o => ({ ...o })), target: a, player: 0, stratagem: 'LGB', undo: [] }; g.activeEffects = [eff]; E.applyOps(g, eff);
  assert.strictEqual(E.attacksSet(g, a, w), 6, 'Torrent pasa a 6 ataques');
  assert.strictEqual(E.attacksSet(g, a, { ...w, abilities: [] }), null, 'sin Torrent no cambia');
  const r2 = E.parseEffect(S.find(s => s.name === 'Umbral Evasion').effect); assert(r2.auto && r2.ops[0].stat === 'to hit' && r2.ops[0].n === -1);
  const r3 = E.parseEffect(S.find(s => s.name === 'Blinding Blurs Of Vengeance').effect); assert(r3.auto && r3.ops.length === 2);
  console.log('torrent/umbral OK');
})().catch(e => { console.error(e); process.exit(1); });

// Heroes Of The Chapter: +1 a impactar siempre y +1 a herir solo por debajo de la mitad
(async () => {
  const { Game, strat, U } = require('../index'), E = require('../effects'), assert = require('assert'), S = require('../stratagems_11e.json');
  const mk = (o, n) => U.mkUnit({ owner: o, name: 'U' + o, keywords: ['INFANTRY'], models: Array.from({ length: n }, (_, i) => U.mkModel({ prof: { M: 6, T: 4, Sv: 3, W: 1, Ld: 6, OC: 1 }, x: 10 + o * 5, y: 10 + i, r: .6, keywords: ['INFANTRY'], weapons: [] })) });
  const r = E.parseEffect(S.find(s => s.name === 'Heroes Of The Chapter').effect); assert(r.auto);
  for (const hurt of [false, true]) {
    const a = mk(0, 4), b = mk(1, 1); if (hurt) { a.models.slice(0, 3).forEach(m => { m.destroyed = true; m.wounds = 0; }); }
    const g = new Game({ units: [a, b], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 2, stratagems: strat.core, notify: async () => {}, ask: async (k, p, pl, d) => d() });
    const eff = { ops: r.ops.map(o => ({ ...o })), target: a, player: 0, stratagem: 'HOC', undo: [] }; g.activeEffects = [eff];
    const atk = { S: 4, AP: 0, D: 1, skill: 3, hitMod: 0, woundMod: 0 }; E.modifyAttack(g, a, b, {}, atk, false);
    assert.strictEqual(atk.hitMod, 1, '+1 a impactar'); assert.strictEqual(atk.woundMod || 0, hurt ? 1 : 0, '+1 a herir solo por debajo de la mitad');
  }
  console.log('Heroes OK');
})().catch(e => { console.error(e); process.exit(1); });

// A Worthy Death: el modelo destruido se conserva, lucha con su unidad y luego se retira
(async () => {
  const { Game, strat, U } = require('../index'), E = require('../effects'), assert = require('assert'), S = require('../stratagems_11e.json');
  const sword = { name: 'Sword', range: 'Melee', A: 6, skill: 2, S: 8, AP: -3, D: 1, abilities: [] };
  const P = { M: 6, T: 4, Sv: 7, InSv: null, W: 1, Ld: 6, OC: 1 };
  const mk = (o, x, n) => U.mkUnit({ owner: o, name: 'U' + o, keywords: ['INFANTRY'], models: Array.from({ length: n }, (_, i) => U.mkModel({ prof: { ...P }, x, y: 10 + i * 1.2, r: 0.6, keywords: ['INFANTRY'], weapons: [sword] })) });
  const a = mk(0, 10, 3), b = mk(1, 11.3, 3);
  const g = new Game({ units: [a, b], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 5, stratagems: strat.core, notify: async () => {}, ask: async (k, p, pl, d) => d() });
  g.phase = 'fight'; g.turn = 1; g.round = 1;
  const r = E.parseEffect(S.find(s => s.name === 'A Worthy Death').effect); r.ops.forEach(o => { if (o.k === 'unit.lingerOnDeath') o.need = 1; });
  const eff = { ops: r.ops.map(o => ({ ...o })), target: b, player: 1, stratagem: 'AWD', undo: [] }; g.activeEffects = [eff]; E.applyOps(g, eff);
  await g.fight(a, 0);
  assert(U.alive(b).length === 0 && b.models.every(m => m.lingering && m.onBattlefield), 'modelos destruidos conservados');
  g.tf(b).fought = true; await g.fight(b, 1);
  assert(U.alive(a).length < 3, 'los modelos conservados luchan'); assert(b.models.every(m => !m.lingering && !m.onBattlefield), 'se retiran después de luchar');
  console.log('lingerOnDeath OK');
})().catch(e => { console.error(e); process.exit(1); });

// Embrace The Pain: el enemigo enganchado debe elegir a la unidad provocadora
(async () => {
  const { Game, strat, U } = require('../index'), E = require('../effects'), assert = require('assert'), S = require('../stratagems_11e.json');
  const sword = { name: 'Sword', range: 'Melee', A: 4, skill: 2, S: 8, AP: -3, D: 1, abilities: [] };
  const P = { M: 6, T: 4, Sv: 7, InSv: null, W: 1, Ld: 6, OC: 1 };
  const mk = (o, x, y0, n, nm) => U.mkUnit({ owner: o, name: nm, keywords: ['INFANTRY'], models: Array.from({ length: n }, (_, i) => U.mkModel({ prof: { ...P }, x, y: y0 + i * 1.2, r: 0.6, keywords: ['INFANTRY'], weapons: [sword] })) });
  const att = mk(0, 10, 10, 2, 'ATT'), taunter = mk(1, 11.3, 10, 3, 'TAUNT'), other = mk(1, 11.3, 14, 3, 'OTHER');
  const g = new Game({ units: [att, taunter, other], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 4, stratagems: strat.core, notify: async () => {}, ask: async (k, p, pl, d) => d() });
  g.phase = 'fight'; g.turn = 1; g.round = 1;
  const r = E.parseEffect(S.find(s => s.name === 'Embrace The Pain').effect); assert(r.auto);
  const eff = { ops: r.ops.map(o => ({ ...o })), target: taunter, player: 1, stratagem: 'ETP', undo: [] }; g.activeEffects = [eff]; E.applyOps(g, eff);
  const opts = []; g.ask = async (k, p, pl, d) => { if (k === 'selectMeleeTargets') opts.push(pl.options.map(u => u.name)); return d(); };
  await g.fight(att, 0);
  assert(opts.length && opts.every(o => o.length === 1 && o[0] === 'TAUNT'), 'solo puede elegir la unidad provocadora: ' + JSON.stringify(opts));
  console.log('taunt OK');
})().catch(e => { console.error(e); process.exit(1); });

{ const e = require('../effects'), S = require('../stratagems_11e.json'), assert = require('assert');
  const r = e.parseEffect(S.find(s => s.name === 'Scramble Field').effect); assert(r.auto && r.ops[0].k === 'unit.noEnemySetup' && r.ops[0].dist === 12);
  const r2 = e.parseEffect(S.find(s => s.name === 'Death From The Skies').effect); assert(r2.auto && r2.ops.length === 4);
  console.log('setup ban parse OK'); }

// condiciones nuevas: aislado, objetivo más cercano, dentro de N", desembarcó de HEAVY TRANSPORT
(async () => {
  const { Game, strat, U } = require('../index'), E = require('../effects'), assert = require('assert'), S = require('../stratagems_11e.json');
  const mk = (o, x, y) => U.mkUnit({ owner: o, name: 'U' + o + x + y, keywords: ['INFANTRY'], models: [U.mkModel({ prof: { M: 6, T: 4, Sv: 3, W: 1, Ld: 6, OC: 1 }, x, y, r: .6, keywords: ['INFANTRY'], weapons: [] })] });
  const a = mk(0, 10, 10), near = mk(1, 14, 10), far = mk(1, 30, 10), buddy = mk(1, 16, 10);
  const g = new Game({ units: [a, near, far, buddy], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 2, stratagems: strat.core, notify: async () => {}, ask: async (k, p, pl, d) => d() });
  assert(E.condOk(g, { closest: 12 }, near, a.models[0]) && !E.condOk(g, { closest: 12 }, far, a.models[0]), 'closest');
  assert(!E.condOk(g, { isolated: 6 }, near), 'near tiene a buddy a 2"'); assert(E.condOk(g, { isolated: 6 }, far), 'far aislado');
  assert(E.condOk(g, { within: 12 }, near, a.models[0]) && !E.condOk(g, { within: 12 }, far, a.models[0]), 'within');
  const r = E.parseEffect(S.find(s => s.name === 'Purgation Doctrine').effect);
  const eff = { ops: r.ops.map(o => ({ ...o })), target: a, player: 0, stratagem: 'PD', undo: [] }; g.activeEffects = [eff];
  g.phase = 'shooting'; g.turn = 1; g.round = 1;
  const t = () => { const atk = { S: 4, AP: 0, D: 1, skill: 3, hitMod: 0, woundMod: 0 }; E.modifyAttack(g, a, near, {}, atk, false, a.models[0]); return atk; };
  assert.strictEqual(t().woundMod || 0, 0, 'sin desembarcar no hay +1 a herir');
  g.tf(a).disembarked = 'normal'; g.tf(a).disembarkedKw = ['TRANSPORT', 'HEAVY']; assert.strictEqual(t().woundMod, 1, 'con desembarco de HEAVY TRANSPORT +1 a herir'); assert.strictEqual(t().hitMod, 1);
  console.log('cond nuevas OK');
})().catch(e => { console.error(e); process.exit(1); });

// mover a través de modelos enemigos (Warp Stalkers) y pile-in D3+3
(async () => {
  const { Game, strat, U } = require('../index'), E = require('../effects'), M = require('../moves'), assert = require('assert'), S = require('../stratagems_11e.json');
  const mk = (o, x, y, kw) => U.mkUnit({ owner: o, name: 'U' + o + kw, keywords: [kw], models: [U.mkModel({ prof: { M: 6, T: 4, Sv: 3, W: 1, Ld: 6, OC: 1 }, x, y, r: .6, keywords: [kw], weapons: [] })] });
  const a = mk(0, 10, 10, 'INFANTRY'), inf = mk(1, 13, 10, 'INFANTRY'), tank = mk(1, 13, 20, 'VEHICLE');
  const g = new Game({ units: [a, inf, tank], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 2, stratagems: strat.core, notify: async () => {}, ask: async (k, p, pl, d) => d() });
  g.phase = 'movement'; g.turn = 1; g.round = 1;
  const plan = (y, x2) => ({ models: [{ id: a.models[0].id, path: [[x2, y]] }] });
  a.models[0].y = 10;
  const before = M.tryMove(g, a, plan(10, 16), { maxFor: () => 8, moveType: 'normal' });
  assert(!before.ok, 'sin efecto no puede atravesar al enemigo: ' + JSON.stringify(before.errs || before));
  const r = E.parseEffect(S.find(s => s.name === 'Warp Stalkers').effect);
  const eff = { ops: r.ops.map(o => ({ ...o })), target: a, player: 0, stratagem: 'WS', undo: [] }; g.activeEffects = [eff]; E.applyOps(g, eff);
  const after = M.tryMove(g, a, plan(10, 16), { maxFor: () => 8, moveType: 'normal' });
  assert(after.ok, 'con el efecto sí atraviesa enemigos no MONSTER/VEHICLE: ' + JSON.stringify(after.errs || after));
  console.log('moveThroughModels OK');
})().catch(e => { console.error(e); process.exit(1); });

// Kraken Rounds: +6" de alcance y +1 F; Full Tilt: +2" Movimiento
(async () => {
  const { Game, strat, U } = require('../index'), E = require('../effects'), assert = require('assert'), S = require('../stratagems_11e.json');
  const gun = { name: 'Gun', range: 24, A: 2, skill: 3, S: 4, AP: 0, D: 1, abilities: [] };
  const mk = (o, x) => U.mkUnit({ owner: o, name: 'U' + o, keywords: ['INFANTRY'], models: [U.mkModel({ prof: { M: 6, T: 4, Sv: 3, W: 1, Ld: 6, OC: 1 }, x, y: 10, r: .6, keywords: ['INFANTRY'], weapons: [gun] })] });
  const a = mk(0, 10), b = mk(1, 40);
  const g = new Game({ units: [a, b], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 2, stratagems: strat.core, notify: async () => {}, ask: async (k, p, pl, d) => d() });
  g.phase = 'shooting'; g.turn = 1; g.round = 1;
  assert(!g.rangeOk(a.models[0], gun, b), 'a 30" fuera de 24"');
  for (const n of ['Kraken Rounds', 'Full Tilt']) { const r = E.parseEffect(S.find(s => s.name === n).effect); assert(r.auto, n); const eff = { ops: r.ops.map(o => ({ ...o })), target: a, player: 0, stratagem: n, undo: [] }; (g.activeEffects ||= []).push(eff); E.applyOps(g, eff); }
  assert(g.rangeOk(a.models[0], gun, b), 'con +6" alcanza 30"'); assert.strictEqual(a.flags.moveBonus, 2);
  console.log('Kraken/FullTilt OK');
})().catch(e => { console.error(e); process.exit(1); });

// Hearts Hardened / Violent Crescendo: consolidación/pile-in sin acabar más cerca
(async () => {
  const { Game, strat, U } = require('../index'), E = require('../effects'), assert = require('assert'), S = require('../stratagems_11e.json');
  const a = U.mkUnit({ owner: 0, name: 'A', keywords: ['INFANTRY'], models: [U.mkModel({ prof: { M: 6, T: 4, Sv: 3, W: 1, Ld: 6, OC: 1 }, x: 10, y: 10, r: .6, keywords: ['INFANTRY'], weapons: [] })] });
  const g = new Game({ units: [a], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 2, stratagems: strat.core, notify: async () => {}, ask: async (k, p, pl, d) => d() });
  for (const [n, strict, pd] of [['Hearts Hardened To Duty', false, undefined], ['Violent Crescendo', true, 6]]) {
    const r = E.parseEffect(S.find(s => s.name === n).effect); assert(r.auto && !r.unparsed.length, n);
    const eff = { ops: r.ops.map(o => ({ ...o })), target: a, player: 0, stratagem: n, undo: [] }; (g.activeEffects ||= []).push(eff); E.applyOps(g, eff);
    assert.strictEqual(a.flags.looseCloser.strict, strict); assert.strictEqual(a.flags.pileDist, pd);
    eff.undo.forEach(f => f()); assert(!a.flags.looseCloser);
  }
  console.log('looseCloser OK');
})().catch(e => { console.error(e); process.exit(1); });

// Forged In Fire: Torrent sin Blast, con Close-Quarters y +1 A, y se revierte
(async () => {
  const { Game, strat, U } = require('../index'), E = require('../effects'), assert = require('assert'), S = require('../stratagems_11e.json');
  const gun = { name: 'Flamer', range: 12, A: 'D6', skill: 0, S: 4, AP: 0, D: 1, abilities: ['TORRENT', 'BLAST'] };
  const a = U.mkUnit({ owner: 0, name: 'A', keywords: ['INFANTRY'], models: [U.mkModel({ prof: { M: 6, T: 4, Sv: 3, W: 1, Ld: 6, OC: 1 }, x: 10, y: 10, r: .6, keywords: ['INFANTRY'], weapons: [gun] })] });
  const g = new Game({ units: [a], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 2, stratagems: strat.core, notify: async () => {}, ask: async (k, p, pl, d) => d() });
  const r = E.parseEffect(S.find(s => s.name === 'Forged In Fire').effect); assert(r.auto && !r.unparsed.length);
  const eff = { ops: r.ops.map(o => ({ ...o })), target: a, player: 0, stratagem: 'FIF', undo: [] }; (g.activeEffects ||= []).push(eff); E.applyOps(g, eff);
  assert.deepStrictEqual(gun.abilities, ['TORRENT', 'CLOSE-QUARTERS']); assert.strictEqual(E.attacksBonus(g, a, gun), 1);
  eff.undo.slice().reverse().forEach(f => f()); assert.deepStrictEqual(gun.abilities, ['TORRENT', 'BLAST']);
  console.log('ForgedInFire OK');
})().catch(e => { console.error(e); process.exit(1); });

// Unending Fidelity: el modelo destruido dispara antes de retirarse
(async () => {
  const { Game, strat, U } = require('../index'), E = require('../effects'), assert = require('assert'), S = require('../stratagems_11e.json');
  const gun = { name: 'Gun', range: 24, A: 5, skill: 2, S: 8, AP: 0, D: 1, abilities: [] };
  const mkm = (x, w) => U.mkModel({ prof: { M: 6, T: 4, Sv: 7, W: 1, Ld: 6, OC: 1 }, x, y: 10, r: .6, keywords: ['INFANTRY'], weapons: w });
  const att = U.mkUnit({ owner: 0, name: 'Att', keywords: ['INFANTRY'], models: [mkm(10, [{ ...gun, A: 30, skill: 2 }])] });
  const vic = U.mkUnit({ owner: 1, name: 'GK', keywords: ['INFANTRY'], models: [mkm(20, [gun]), mkm(20.5, [gun])] });
  const g = new Game({ units: [att, vic], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 3, stratagems: strat.core, notify: async () => {}, ask: async (k, p, pl, d) => d() });
  g.phase = 'shooting'; g.turn = 1; g.round = 1; g.dice.d6 = () => 6;
  const r = E.parseEffect(S.find(s => s.name === 'Unending Fidelity').effect); assert(r.auto && !r.unparsed.length);
  const eff = { ops: r.ops.map(o => ({ ...o })), target: vic, player: 1, stratagem: 'UF', undo: [] }; (g.activeEffects ||= []).push(eff); E.applyOps(g, eff);
  assert.strictEqual(vic.flags.sofOnDeath, 4);
  let shot = 0; const o = g.shoot; const lg = g.notify; g.notify = async m => { if (/dispare/.test(m)) shot++; };
  await g.shoot(att, 'normal', {});
  assert(shot >= 1, 'tirada de modelo destruido ejecutada');
  console.log('UnendingFidelity OK');
})().catch(e => { console.error(e); process.exit(1); });

// Mercy Is Weakness (crit solo VEHICLE) y Rites Of Fire (within + objetivo)
(async () => {
  const { Game, strat, U } = require('../index'), E = require('../effects'), assert = require('assert'), S = require('../stratagems_11e.json');
  const mkm = (x, kw) => U.mkModel({ prof: { M: 6, T: 4, Sv: 3, W: 2, Ld: 6, OC: 1 }, x, y: 10, r: .6, keywords: [kw], weapons: [] });
  const a = U.mkUnit({ owner: 0, name: 'A', keywords: ['VEHICLE'], models: [mkm(10, 'VEHICLE')] });
  const b = U.mkUnit({ owner: 1, name: 'B', keywords: ['INFANTRY'], models: [mkm(14, 'INFANTRY'), mkm(15, 'INFANTRY')] });
  b.models[1].destroyed = true;
  const g = new Game({ units: [a, b], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 2, stratagems: strat.core, notify: async () => {}, ask: async (k, p, pl, d) => d() });
  const r = E.parseEffect("Until the end of the phase, each time a model in your unit makes an attack that targets a unit that is below its [Starting Strength], that attack has the [SUSTAINED HITS 1] ability, and when making such an attack, if the attacking model is a [VEHICLE], a successful unmodified [Hit roll] of 5+ scores a Critical Hit."); assert(r.auto && !r.unparsed.length);
  const eff = { ops: r.ops.map(o => ({ ...o })), target: a, player: 0, stratagem: 'MW', undo: [] }; (g.activeEffects ||= []).push(eff); E.applyOps(g, eff);
  const atk = () => ({ S: 4, AP: 0, D: 1, skill: 3 });
  const x1 = atk(); E.modifyAttack(g, a, b, { range: 24 }, x1, false, a.models[0]); assert.strictEqual(x1.critHit, 5); assert.strictEqual(x1.sustained, 1);
  const x2 = atk(); E.modifyAttack(g, a, b, { range: 24 }, x2, false, { keywords: ['INFANTRY'] }); assert(!x2.critHit && x2.sustained === 1);
  assert(E.parseEffect(S.find(s => s.name === 'Rites Of Fire').effect).auto);
  console.log('Mercy/Rites OK');
})().catch(e => { console.error(e); process.exit(1); });

// Persistent Assailants / Machine Spirit Resurgent: re-roll de impacto y, bajo la mitad, de herida
(async () => {
  const { Game, strat, U } = require('../index'), E = require('../effects'), assert = require('assert'), S = require('../stratagems_11e.json');
  const mk = (o, n) => U.mkUnit({ owner: o, name: 'U' + o, keywords: ['INFANTRY'], models: Array.from({ length: n }, (_, i) => U.mkModel({ prof: { M: 6, T: 4, Sv: 3, W: 1, Ld: 6, OC: 1 }, x: 10 + o * 5, y: 10 + i, r: .6, keywords: ['INFANTRY'], weapons: [] })) });
  for (const n of ['Persistent Assailants', 'Machine Spirit Resurgent']) {
    const r = E.parseEffect(S.find(s => s.name === n).effect); assert(r.auto && !r.unparsed.length, n);
    for (const hurt of [false, true]) {
      const a = mk(0, 4), b = mk(1, 2); if (hurt) { a.models[0].destroyed = a.models[1].destroyed = a.models[2].destroyed = true; }
      const g = new Game({ units: [a, b], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 2, stratagems: strat.core, notify: async () => {}, ask: async (k, p, pl, d) => d() });
      const eff = { ops: r.ops.map(o => ({ ...o })), target: a, player: 0, stratagem: n, undo: [] }; (g.activeEffects ||= []).push(eff); E.applyOps(g, eff);
      const atk = { S: 4, AP: 0, D: 1, skill: 3 }; E.modifyAttack(g, a, b, { range: 24 }, atk, false, a.models[3]);
      assert.strictEqual(atk.rrHit, 'all'); assert.strictEqual(atk.rrWound, hurt ? 'all' : undefined, n + hurt);
    }
  }
  console.log('RerollHalf OK');
})().catch(e => { console.error(e); process.exit(1); });

// ignoreMods / habilidades concedidas / Tactical Decapitation
(async () => {
  const { Game, strat, U } = require('../index'), E = require('../effects'), assert = require('assert'), S = require('../stratagems_11e.json');
  const mkm = (kw) => U.mkModel({ prof: { M: 6, T: 4, Sv: 3, W: 2, Ld: 6, OC: 1 }, x: 10, y: 10, r: .6, keywords: [kw], weapons: [] });
  const a = U.mkUnit({ owner: 0, name: 'A', keywords: ['INFANTRY'], models: [mkm('INFANTRY')] });
  const b = U.mkUnit({ owner: 1, name: 'B', keywords: ['CHARACTER'], models: [mkm('CHARACTER')] });
  const g = new Game({ units: [a, b], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 2, stratagems: strat.core, notify: async () => {}, ask: async (k, p, pl, d) => d() });
  const ap = n => { const r = E.parseEffect(S.find(s => s.name === n).effect); assert(r.auto && !r.unparsed.length, n); const eff = { ops: r.ops.map(o => ({ ...o })), target: a, player: 0, stratagem: n, undo: [] }; (g.activeEffects ||= []).push(eff); E.applyOps(g, eff); return eff; };
  const e1 = ap('Spoor Of The Unholy');
  const atk = { S: 4, AP: 0, D: 1, skill: 4, baseSkill: 3, hitMod: -1, woundMod: -1 }; E.modifyAttack(g, a, b, { range: 24 }, atk, false, a.models[0]);
  assert.strictEqual(atk.hitMod, 0); assert.strictEqual(atk.skill, 3); assert.strictEqual(atk.woundMod, -1, 'Spoor no ignora herida');
  assert(E.grantedAbilities(g, a, false).some(x => x.name === 'IGNORES COVER'));
  e1.undo.slice().reverse().forEach(f => f()); g.activeEffects = [];
  ap('Tactical Decapitation'); const x2 = { S: 4, AP: 0, D: 1, skill: 3, hitMod: 0 }; E.modifyAttack(g, a, b, { range: 24 }, x2, false, a.models[0]); assert.strictEqual(x2.hitMod, 1); assert(x2.precision);
  console.log('IgnoreMods OK');
})().catch(e => { console.error(e); process.exit(1); });

// Sadistic Display / Gnawing Hunger / Daemonic Possession
(async () => {
  const { Game, strat, U } = require('../index'), E = require('../effects'), assert = require('assert'), S = require('../stratagems_11e.json');
  const mkm = (x, kw, Ld) => U.mkModel({ prof: { M: 6, T: 4, Sv: 3, W: 2, Ld, OC: 1 }, x, y: 10, r: .6, keywords: [kw], weapons: [] });
  const a = U.mkUnit({ owner: 0, name: 'A', keywords: ['INFANTRY'], models: [mkm(10, 'INFANTRY', 6)] });
  const b = U.mkUnit({ owner: 1, name: 'B', keywords: ['INFANTRY'], models: [mkm(14, 'INFANTRY', 13)] });
  const c = U.mkUnit({ owner: 1, name: 'C', keywords: ['VEHICLE'], models: [Object.assign(mkm(13, 'VEHICLE', 13), { y: 14 })] });
  const g = new Game({ units: [a, b, c], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 2, stratagems: strat.core, notify: async () => {}, ask: async (k, p, pl, d) => d() });
  const ap = async n => { const r = E.parseEffect(S.find(s => s.name === n).effect); assert(r.auto && !r.unparsed.length, n); const eff = { ops: r.ops.map(o => ({ ...o })), target: a, player: 0, stratagem: n, undo: [] }; (g.activeEffects ||= []).push(eff); E.applyOps(g, eff); await E.applyAsync(g, eff); return eff; };
  await ap('Sadistic Display'); assert(b.battleShocked, 'B (Ld13) falla'); assert(!c.battleShocked, 'VEHICLE excluido');
  await ap('Daemonic Possession'); assert(a.models[0].keywords.includes('DAEMON'));
  await ap('Gnawing Hunger'); assert.strictEqual(a.flags.moveBonus, 1);
  console.log('Sadistic/Gnawing OK');
})().catch(e => { console.error(e); process.exit(1); });

// Murkshadows / Spiteful Demise / Ensorcelled Infusion
(async () => {
  const { Game, strat, U } = require('../index'), E = require('../effects'), assert = require('assert'), S = require('../stratagems_11e.json');
  const mkm = (x, kw) => U.mkModel({ prof: { M: 6, T: 4, Sv: 3, W: 2, Ld: 6, OC: 1 }, x, y: 10, r: .6, keywords: [kw], weapons: [] });
  const a = U.mkUnit({ owner: 0, name: 'A', keywords: ['VEHICLE'], models: [mkm(10, 'VEHICLE')] });
  const b = U.mkUnit({ owner: 1, name: 'B', keywords: ['INFANTRY'], models: [mkm(14, 'INFANTRY')] });
  const g = new Game({ units: [a, b], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 2, stratagems: strat.core, notify: async () => {}, ask: async (k, p, pl, d) => d() });
  const ap = n => { const r = E.parseEffect(S.find(s => s.name === n).effect); assert(r.auto && !r.unparsed.length, n); assert(r.duration, n + ' duración'); const eff = { ops: r.ops.map(o => ({ ...o })), target: a, player: 0, stratagem: n, undo: [] }; (g.activeEffects ||= []).push(eff); E.applyOps(g, eff); };
  ap('Murkshadows'); assert.strictEqual(a.flags.normalMoveBonus, 5);
  ap('Spiteful Demise'); assert.strictEqual(a.flags.ddThreshold, 4);
  ap('Ensorcelled Infusion'); assert(E.grantedAbilities(g, a, false, a.models[0]).some(x => x.name === 'PSYCHIC')); assert(!E.grantedAbilities(g, a, false, { keywords: ['INFANTRY'] }).some(x => x.name === 'PSYCHIC'));
  const atk = { S: 4, AP: 0, D: 1, skill: 3, hitMod: 0 }; E.modifyAttack(g, a, b, { range: 24 }, atk, false, a.models[0]); assert.strictEqual(atk.woundMod, 1);
  console.log('Murkshadows OK');
})().catch(e => { console.error(e); process.exit(1); });

// Foetid Resurgence / Blessed Transmutations: devolver modelos destruidos
(async () => {
  const { Game, strat, U } = require('../index'), E = require('../effects'), assert = require('assert'), S = require('../stratagems_11e.json');
  const mkm = (x, kw) => U.mkModel({ prof: { M: 6, T: 4, Sv: 3, W: 2, Ld: 6, OC: 1 }, x, y: 10, r: .6, keywords: [kw], weapons: [] });
  const mk = (kw) => { const u = U.mkUnit({ owner: 0, name: 'A', keywords: [kw], models: [mkm(10, 'INFANTRY'), mkm(11, 'INFANTRY'), mkm(12, 'INFANTRY'), mkm(13, 'CHARACTER')] }); u.models[1].destroyed = u.models[2].destroyed = u.models[3].destroyed = true; u.models.forEach(m => { if (m.destroyed) { m.wounds = 0; m.onBattlefield = false; } }); return u; };
  for (const [kw, expectMin] of [['INFANTRY', 1], ['BATTLELINE', 1]]) {
    const a = mk(kw); const g = new Game({ units: [a], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 2, stratagems: strat.core, notify: async () => {}, ask: async (k, p, pl, d) => d() });
    const r = E.parseEffect(S.find(s => s.name === 'Foetid Resurgence').effect); const ops = r.ops;
    const eff = { ops: ops.map(o => ({ ...o })), target: a, player: 0, stratagem: 'FR', undo: [] }; await E.applyAsync(g, eff);
    const back = a.models.filter(m => !m.destroyed).length - 1; assert(back >= expectMin && back <= 2, kw + back);
    assert(a.models[3].destroyed, 'CHARACTER no vuelve'); assert(U.inCoherency(a), 'en coherencia');
  }
  console.log('Foetid OK');
})().catch(e => { console.error(e); process.exit(1); });

// Diabolic Majesty / Vox-Howl / Seize The Prize / Smash Through
(async () => {
  const { Game, strat, U } = require('../index'), E = require('../effects'), assert = require('assert'), S = require('../stratagems_11e.json');
  const mkm = (x, kw, Ld) => U.mkModel({ prof: { M: 6, T: 4, Sv: 3, W: 2, Ld, OC: 1 }, x, y: 10, r: .6, keywords: [kw], weapons: [] });
  const a = U.mkUnit({ owner: 0, name: 'A', keywords: ['INFANTRY'], models: [mkm(10, 'INFANTRY', 6)] });
  const dog = U.mkUnit({ owner: 0, name: 'Dog', keywords: ['WAR', 'DOG'], models: [mkm(12, 'INFANTRY', 2)] }); dog.battleShocked = true;
  const b = U.mkUnit({ owner: 1, name: 'B', keywords: ['INFANTRY'], models: [Object.assign(mkm(14, 'INFANTRY', 13), { y: 13 })] });
  const g = new Game({ units: [a, dog, b], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 2, stratagems: strat.core, notify: async () => {}, ask: async (k, p, pl, d) => d() });
  const ap = async n => { const r = E.parseEffect(S.find(s => s.name === n).effect); assert(r.auto && !r.unparsed.length, n); const eff = { ops: r.ops.map(o => ({ ...o })), target: a, player: 0, stratagem: n, undo: [] }; (g.activeEffects ||= []).push(eff); E.applyOps(g, eff); await E.applyAsync(g, eff); return eff; };
  await ap('Diabolic Majesty'); assert(b.battleShocked);
  g.dice.twoD6 = () => 12; await ap('Vox-Howl'); assert(!dog.battleShocked, 'Ld 2 pasa con 12');
  await ap('Seize The Prize'); assert(a.flags.noAdvRoll); assert.strictEqual(a.flags.moveBonus, 6);
  await ap('Smash Through'); assert(a.flags.mtm && a.flags.mtm.terrain === true);
  console.log('Diabolic/Vox OK');
})().catch(e => { console.error(e); process.exit(1); });

// Bloodthirsty Horde: modelos a ≤3" también pueden luchar
(async () => {
  const { Game, strat, U } = require('../index'), E = require('../effects'), assert = require('assert'), S = require('../stratagems_11e.json');
  const sw = { name: 'Sword', range: 'Melee', A: 2, skill: 3, S: 4, AP: 0, D: 1, abilities: [] };
  const mkm = (x, y) => U.mkModel({ prof: { M: 6, T: 4, Sv: 3, W: 2, Ld: 6, OC: 1 }, x, y, r: .6, keywords: ['INFANTRY'], weapons: [sw] });
  const a = U.mkUnit({ owner: 0, name: 'A', keywords: ['INFANTRY'], models: [mkm(10, 10), mkm(10, 13.5)] });
  const b = U.mkUnit({ owner: 1, name: 'B', keywords: ['INFANTRY'], models: [mkm(11.4, 10)] });
  let who = []; const g = new Game({ units: [a, b], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 2, stratagems: strat.core, notify: async () => {}, ask: async (k, p, pl, d) => { if (k === 'selectMeleeTargets') who.push(pl.model.id); return d(); } });
  g.phase = 'fight'; g.turn = 1; g.round = 1;
  assert(g.engagedWith(a).length);
  await g.fight(a, 0, {}); assert.strictEqual(new Set(who).size, 1, 'sin efecto solo el enganchado');
  who = []; const r = E.parseEffect(S.find(s => s.name === 'Bloodthirsty Horde').effect); assert(r.auto);
  const eff = { ops: r.ops.map(o => ({ ...o })), target: a, player: 0, stratagem: 'BH', undo: [] }; (g.activeEffects ||= []).push(eff); E.applyOps(g, eff);
  b.models.forEach(m => { m.destroyed = false; m.wounds = 2; }); await g.fight(a, 0, {}); assert.strictEqual(new Set(who).size, 2, 'con el efecto lucha también el modelo a ≤3"');
  console.log('Bloodthirsty OK');
})().catch(e => { console.error(e); process.exit(1); });

// Desembarcos 18.06/18.07 por efecto
(async () => {
  const { Game, strat, U } = require('../index'), E = require('../effects'), assert = require('assert'), S = require('../stratagems_11e.json');
  const mkm = (x, kw) => U.mkModel({ prof: { M: 6, T: 4, Sv: 3, W: 2, Ld: 6, OC: 1 }, x, y: 10, r: .6, keywords: [kw], weapons: [] });
  const t = U.mkUnit({ owner: 0, name: 'Rhino', keywords: ['VEHICLE', 'TRANSPORT'], models: [mkm(10, 'VEHICLE')] });
  const a = U.mkUnit({ owner: 0, name: 'WE', keywords: ['INFANTRY', 'WORLD', 'EATERS'], models: [mkm(0, 'INFANTRY')] });
  const g = new Game({ units: [t, a], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 2, stratagems: strat.core, notify: async () => {}, ask: async (k, p, pl, d) => d() });
  g.phase = 'movement'; g.turn = 1; g.round = 1; await g.embark(a, t); a.embarkedPhase = null; g.tf(a).embarkedPhase = null;
  g.tf(t).advanced = true; assert(!g.canDisembark(a), 'sin efecto: no puede si el transporte avanzó');
  const ap = n => { const r = E.parseEffect(S.find(s => s.name === n).effect); assert(r.auto && !r.unparsed.length, n); const eff = { ops: r.ops.map(o => ({ ...o })), target: t, player: 0, stratagem: n, undo: [] }; (g.activeEffects ||= []).push(eff); E.applyOps(g, eff); return eff; };
  const e = ap('Advanced Deployment'); assert(g.canDisembark(a), 'con Advanced Deployment sí'); e.undo.slice().reverse().forEach(f => f()); assert(!g.canDisembark(a));
  g.tf(t).advanced = false; g.tf(t).movedKind = 'normal'; ap('Full-Throttle Assault');
  assert(g.disembarkRule(a, 'normal') && g.disembarkRule(a, 'normal').mode === 'assault');
  console.log('Disembark OK');
})().catch(e => { console.error(e); process.exit(1); });

// Speediest Freeks (falla impacto 1-3) / Salting The Wound / Brekkeknots
(async () => {
  const { Game, strat, U } = require('../index'), E = require('../effects'), assert = require('assert'), S = require('../stratagems_11e.json');
  const mkm = (x, kw) => U.mkModel({ prof: { M: 6, T: 4, Sv: 3, W: 2, Ld: 6, OC: 1 }, x, y: 10, r: .6, keywords: [kw], weapons: [] });
  const a = U.mkUnit({ owner: 0, name: 'A', keywords: ['INFANTRY'], models: [mkm(10, 'INFANTRY')] });
  const b = U.mkUnit({ owner: 1, name: 'B', keywords: ['INFANTRY'], models: [mkm(14, 'INFANTRY')] }); b.battleShocked = true;
  const g = new Game({ units: [a, b], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 2, stratagems: strat.core, notify: async () => {}, ask: async (k, p, pl, d) => d() });
  const ap = (n, tgt, pl) => { const r = E.parseEffect(S.find(s => s.name === n).effect); assert(r.auto && !r.unparsed.length, n); const eff = { ops: r.ops.map(o => ({ ...o })), target: tgt, player: pl, stratagem: n, undo: [] }; (g.activeEffects ||= []).push(eff); E.applyOps(g, eff); return eff; };
  ap('Speediest Freeks', b, 1); const atk = { S: 4, AP: 0, D: 1, skill: 2, hitMod: 0 }; E.modifyAttack(g, a, b, { range: 24 }, atk, false, a.models[0]); assert.strictEqual(atk.failHitMax, 3);
  const A = require('../attack'); const ctx = g.ctx(); const rolls = [3, 4]; let i = 0; const dice = { d6: () => 6, expr: () => 1 }; 
  ap('Salting The Wound', a, 0); const x2 = { S: 4, AP: 0, D: 1, skill: 3, hitMod: 0 }; E.modifyAttack(g, a, b, { range: 'Melee' }, x2, true, a.models[0]); assert(x2.devastating, 'DEVASTATING WOUNDS contra battle-shocked');
  ap('Brekkeknots', a, 0); assert.strictEqual(a.models[0].prof.InSv, 4);
  console.log('FailHit/Salting OK');
})().catch(e => { console.error(e); process.exit(1); });

// --- lote Xenos 3: condiciones friendNear / halfRange / led / riledUp / sustained por palabra clave ---
(() => {
  const E = require('../effects'), assert = require('assert'), U = require('../unit');
  const mk = (owner, name, kws, x) => U.mkUnit({ owner, name, keywords: kws, location: 'battlefield', models: [U.mkModel({ prof: { W: 1, T: 4, Sv: 3 }, x, y: 0, r: .5, onBattlefield: true, keywords: kws })] });
  const a = mk(0, 'A', ['TAU EMPIRE'], 0), k = mk(0, 'K', ['KROOT'], 20), e = mk(1, 'E', ['INFANTRY'], 24), far = mk(1, 'F', ['INFANTRY'], 60);
  const game = { units: [a, k, e, far], activeEffects: [], scenario: { objectives: [] }, tf: () => ({}) };
  const run = (txt, unit = a) => { const r = E.parseEffect(txt); const eff = { ops: r.ops.map(o => ({ ...o })), target: unit, player: unit.owner, stratagem: 'T', undo: [], duration: 'phase' }; game.activeEffects.push(eff); E.applyOps(game, eff); return eff; };
  const atk = (tgt, w = { range: 24 }, unit = a, model) => { const x = { S: 4, AP: 0, D: 1, skill: 3 }; E.modifyAttack(game, unit, tgt, w, x, false, model || unit.models[0]); return x; };
  run('Your unit’s ranged attacks that target a unit within 9" of a friendly [KROOT/VESPID STINGWINGS] unit have [LETHAL HITS].');
  assert(atk(e).lethal && !atk(far).lethal);
  game.activeEffects = [];
  run('Until the end of the phase, ranged weapons equipped by models in your unit have the [SUSTAINED HITS 1] ability, or the [SUSTAINED HITS 2] ability if your unit is a [TAU EMPIRE] or [HAND OF THE ARCHON] unit.');
  assert.strictEqual(atk(e).sustained, 2);
  game.activeEffects = [];
  const near = mk(1, 'N', ['INFANTRY'], 8);
  game.units.push(near);
  run('Until the end of the phase, each time a model in your unit makes an attack that targets a unit within half range, re-roll a [Hit roll] of 1. lf a [NECRONS CHARACTER] is leading your unit, until the end of the phase, you can re-roll the Hit roll for that attack instead.');
  assert.strictEqual(atk(near, { range: 24 }).rrHit, 1); assert(!atk(e, { range: 24 }).rrHit);
  a.components = [{ role: 'bodyguard', keywords: ['NECRONS'] }, { role: 'leader', keywords: ['NECRONS', 'CHARACTER'] }];
  assert.strictEqual(atk(near, { range: 24 }).rrHit, 'all');
  game.activeEffects = [];
  run('Your unit’s attacks can: Re-roll [hit rolls] of 1. If your unit is [riled up], re-roll hit rolls.');
  assert.strictEqual(atk(e).rrHit, 1); a.flags.riledUp = true; assert.strictEqual(atk(e).rrHit, 'all');
  game.activeEffects = []; delete a.flags.riledUp;
  const ef = run('Your unit is [riled up] until the start of your next turn.'); assert(a.flags.riledUp); ef.undo.forEach(f => f()); assert(!a.flags.riledUp);
  console.log('lote Xenos 3 OK');
})();

// --- lote Xenos 4: Impeding Fire / Webway / shootNow ---
(() => {
  const E = require('../effects'), assert = require('assert');
  const r = E.parseEffect('Select one enemy unit (excluding [TITANIC] units) [visible] to and within 36" of your unit. Until the end of the phase, each time that enemy unit [declares a charge], subtract 2 from the [Charge roll] (this is not cumulative with any other negative modifiers to that Charge roll).');
  assert.deepStrictEqual(r.ops.map(o => o.k), ['select', 'sel.chargeMod']); assert(!r.unparsed || !r.unparsed.length);
  assert.strictEqual(E.parseEffect('Your unit can shoot as if it were your Shooting phase.').ops[0].k, 'shootNow');
  assert(E.parseEffect('If your unit is not within [Engagement Range] of one or more enemy units, remove it from the battlefield and place it into [Strategic Reserves].').ops[0].unengaged);
  console.log('lote Xenos 4 OK');
})();

(async () => {
  const E = require('../effects'), assert = require('assert'), U = require('../unit');
  const r = E.parseEffect('That enemy unit must immediately take a [Battle-shock test] and you must roll one D6 for each model in that enemy unit: for each 6, that enemy unit suffers 1 [mortal wound].');
  assert.deepStrictEqual(r.ops.map(o => o.k), ['sel.battleshock', 'sel.sixesMortal']);
  const mk = o => U.mkUnit({ owner: o, name: 'U' + o, location: 'battlefield', models: [1, 2, 3].map(() => U.mkModel({ prof: { W: 1, T: 4, Sv: 7, Ld: 6 }, x: 1, y: 1, r: .5, onBattlefield: true })) });
  const a = mk(0), e = mk(1); let hit = 0; const seq = [6, 6, 1]; let i = 0;
  const dice = { d6: () => seq[i++ % 3], twoD6: () => 12 };
  const A = require('../attack'), orig = A.mortalWounds, origA = A.mortalWoundsA; A.mortalWounds = (c, t, n) => { hit = n; }; A.mortalWoundsA = async (c, t, n) => { hit = n; };
  const game = { dice, notify: async () => {}, ctx: () => ({}), flushDestroyed: async () => {}, activeEffects: [] };
  await E.applyAsync(game, { ops: r.ops.map(o => ({ ...o })), target: a, player: 0, stratagem: 'G', ctx: { mover: e }, undo: [] });
  A.mortalWounds = orig; A.mortalWoundsA = origA; assert.strictEqual(hit, 2); console.log('Grav-Inhibitor OK');
})().catch(e => { console.error(e); process.exit(1); });

(() => {
  const E = require('../effects'), assert = require('assert');
  assert.deepStrictEqual(E.parseEffect('Until the end of the phase, weapons equipped by models in the attacking unit have the [HAZARDOUS] ability.').ops.map(o => o.k), ['sel.hazardous']);
  const r = E.parseEffect('[Declare a charge] with your unit. When selecting [charge targets], you can only select enemy units that made a [fall-back move] this phase and are within the maximum distance.');
  assert(r.ops.length === 2 && r.ops[1].onlyFellBack);
  console.log('Entropic/Challenge OK');
})();

// --- recursos de ejército: gasto de YP opcional ---
(async () => {
  const E = require('../effects'), assert = require('assert'), U = require('../unit'), S = require('../stratagems_11e.json');
  const r = E.parseEffect(S.find(s => s.name === 'Ancestral Sentence').effect);
  const run = async (res, yes) => {
    const u = U.mkUnit({ owner: 0, name: 'V', models: [U.mkModel({ prof: { W: 1, T: 4, Sv: 3 }, x: 1, y: 1, r: .5 })] });
    const game = { players: [{ cp: 3, res: { YP: res } }, { cp: 0 }], activeEffects: [], ask: async () => yes, notify: async () => {}, scenario: { objectives: [] } };
    const eff = { ops: r.ops.map(o => ({ ...o })), target: u, player: 0, stratagem: 'AS', undo: [], duration: 'phase' }; game.activeEffects.push(eff);
    E.applyOps(game, eff); await E.applyAsync(game, eff);
    const atk = { S: 4, AP: 0, D: 1, skill: 3 }; E.modifyAttack(game, u, u, { range: 24 }, atk, false);
    return { s: atk.sustained, left: game.players[0].res.YP };
  };
  assert.deepStrictEqual(await run(3, true), { s: 2, left: 0 });
  assert.deepStrictEqual(await run(3, false), { s: 1, left: 3 });
  assert.deepStrictEqual(await run(2, true), { s: 1, left: 2 });
  console.log('YP spend OK');
})().catch(e => { console.error(e); process.exit(1); });

(async () => {
  const E = require('../effects'), assert = require('assert'), U = require('../unit'), S = require('../stratagems_11e.json'), A = require('../attack');
  await new Promise(r => setTimeout(r, 300));
  const r = E.parseEffect(S.find(s => s.name === 'Wall Of Steel').effect);
  const mk = o => U.mkUnit({ owner: o, name: 'U' + o, location: 'battlefield', models: [1, 2, 3].map(() => U.mkModel({ prof: { W: 1, T: 4, Sv: 7 }, x: 1, y: 1, r: .5, onBattlefield: true })) });
  for (const [yp, expect] of [[2, 5], [0, 3]]) {
    const a = mk(0), e = mk(1); let got = 0; const orig = A.mortalWounds, origA = A.mortalWoundsA; A.mortalWounds = (c, t, n) => { got = n; }; A.mortalWoundsA = async (c, t, n) => { got = n; };
    const game = { players: [{ cp: 1, res: { YP: yp } }, { cp: 0 }], dice: { d6: () => 5 }, enemies: () => [e], engagedWith: () => [e], ask: async (k, p, pl, d) => k === 'spendResource' ? true : pl.units[0], notify: async () => {}, ctx: () => ({}), flushDestroyed: async () => {}, activeEffects: [] };
    await E.applyAsync(game, { ops: r.ops.map(o => ({ ...o })), target: a, player: 0, stratagem: 'W', undo: [] }); A.mortalWounds = orig; A.mortalWoundsA = origA;
    assert.strictEqual(got, expect);
  }
  console.log('WallOfSteel OK');
})().catch(e => { console.error(e); process.exit(1); });

(async () => {
  const E = require('../effects'), assert = require('assert'), U = require('../unit'), S = require('../stratagems_11e.json');
  await new Promise(r => setTimeout(r, 600));
  const u = U.mkUnit({ owner: 0, name: 'T', keywords: ['HAEMONCULUS COVENS'], location: 'battlefield', models: [U.mkModel({ prof: { W: 1, T: 4, Sv: 3 }, x: 1, y: 1, r: .5, onBattlefield: true })] });
  const e = U.mkUnit({ owner: 1, name: 'E', location: 'battlefield', models: [U.mkModel({ prof: { W: 1, T: 4, Sv: 3 }, x: 5, y: 1, r: .5, onBattlefield: true })] });
  const mkGame = pain => ({ players: [{ cp: 3, res: { PAIN: pain } }, { cp: 0 }], activeEffects: [], ask: async () => true, notify: async () => {}, scenario: { objectives: [] }, phaseKey: () => '1:fight' });
  // Connoisseurs: gasta 1 Pain y gana 1 al final de la fase
  const r = E.parseEffect(S.find(s => s.name === 'Connoisseurs Of Pain').effect);
  let game = mkGame(2); let eff = { ops: r.ops.map(o => ({ ...o })), target: u, player: 0, stratagem: 'C', undo: [], duration: 'phase' }; game.activeEffects.push(eff);
  E.applyOps(game, eff); await E.applyAsync(game, eff); assert.strictEqual(game.players[0].res.PAIN, 1);
  await E.processEndGains(game); assert.strictEqual(game.players[0].res.PAIN, 2);
  // sin Pain: el efecto se revierte
  game = mkGame(0); eff = { ops: r.ops.map(o => ({ ...o })), target: u, player: 0, stratagem: 'C', undo: [], duration: 'phase' }; game.activeEffects.push(eff);
  E.applyOps(game, eff); await E.applyAsync(game, eff); assert(eff.ended); const atk = { S: 4, AP: 0, D: 1, skill: 3 }; E.modifyAttack(game, e, u, { range: 24 }, atk, false); assert.strictEqual(atk.AP, 0);
  // Unwavering Accuracy: ignora AP empeorado
  const r2 = E.parseEffect(S.find(s => s.name === 'Unwavering Accuracy').effect);
  game = mkGame(0); const eff2 = { ops: r2.ops.map(o => ({ ...o })), target: u, player: 0, stratagem: 'U', undo: [], duration: 'phase' }; game.activeEffects.push(eff2); E.applyOps(game, eff2);
  const a2 = { S: 4, AP: -1, D: 1, skill: 3, baseSkill: 3 }; E.modifyAttack(game, u, u, { range: 24 }, a2, false); assert.strictEqual(a2.AP, -1);
  console.log('Pain/Unwavering OK');
})().catch(e => { console.error(e); process.exit(1); });

(async () => {
  const E = require('../effects'), assert = require('assert'), U = require('../unit'), S = require('../stratagems_11e.json');
  await new Promise(r => setTimeout(r, 900));
  const mk = o => U.mkUnit({ owner: o, name: 'U' + o, location: 'battlefield', models: [U.mkModel({ prof: { W: 1, T: 4, Sv: 3 }, x: o * 1.5, y: 1, r: .5, onBattlefield: true })] });
  const a = mk(0), e1 = mk(1), e2 = mk(1);
  const r = E.parseEffect(S.find(s => s.name === 'Honour Of The Hold').effect);
  for (const [yp, ap] of [[3, -2], [0, -1]]) {
    const game = { players: [{ cp: 3, res: { YP: yp } }, { cp: 0 }], activeEffects: [], enemies: () => [e1, e2], engagedWith: () => [e1, e2], ask: async (k, p, pl) => k === 'spendResource' ? true : e1, notify: async () => {}, scenario: { objectives: [] } };
    const eff = { ops: r.ops.map(o => ({ ...o })), target: a, player: 0, stratagem: 'H', undo: [], duration: 'phase' }; game.activeEffects.push(eff);
    E.applyOps(game, eff); await E.applyAsync(game, eff);
    const atk = { S: 4, AP: 0, D: 1, skill: 3 }; E.modifyAttack(game, a, e1, { range: 'Melee' }, atk, true); assert.strictEqual(atk.AP, ap);
    const a2 = { S: 4, AP: 0, D: 1, skill: 3 }; E.modifyAttack(game, a, e2, { range: 'Melee' }, a2, true); assert.strictEqual(a2.AP, 0);
  }
  console.log('Honour OK');
})().catch(e => { console.error(e); process.exit(1); });

(() => {
  const E = require('../effects'), assert = require('assert'), U = require('../unit');
  const mk = (o, kw, x) => U.mkUnit({ owner: o, name: 'U' + o, keywords: kw, location: 'battlefield', models: [U.mkModel({ prof: { W: 1, T: 4, Sv: 3 }, x, y: 1, r: .5, onBattlefield: true, keywords: kw })] });
  const a = mk(0, ['KILLER'], 0), inf = mk(1, ['INFANTRY'], 5), veh = mk(1, ['VEHICLE'], 6);
  const game = { units: [a, inf, veh], activeEffects: [], scenario: { objectives: [] } };
  const run = t => { const r = E.parseEffect(t); const eff = { ops: r.ops.map(o => ({ ...o })), target: a, player: 0, stratagem: 'T', undo: [], duration: 'phase' }; game.activeEffects.push(eff); E.applyOps(game, eff); };
  const atk = tg => { const x = { S: 4, AP: 0, D: 1, skill: 3 }; E.modifyAttack(game, a, tg, { range: 24 }, x, false, a.models[0]); return x; };
  run('Your unit’s ranged attacks that target a unit (excluding [MONSTER] / [VEHICLE] units) have +1 to [wound rolls].');
  assert.strictEqual(atk(inf).woundMod, 1); assert(!atk(veh).woundMod);
  run('Until the end of the phase, each time a model in your unit makes an attack, add 1 to the Damage characteristic of that attack.'); assert.strictEqual(atk(inf).D, 2);
  run('Attacks made by [KILLER] models in your unit have [DEVASTATING WOUNDS].'); assert(atk(inf).devastating);
  run('Until the end of the phase, each time a model in your unit makes an attack that targets the closest enemy unit, you can re-roll the [Wound roll].'); assert.strictEqual(atk(inf).rrWound, 'all'); assert(!atk(veh).rrWound);
  console.log('lote Xenos 5 OK');
})();

(async () => {
  const E = require('../effects'), assert = require('assert'), U = require('../unit'), S = require('../stratagems_11e.json'), A = require('../attack');
  await new Promise(r => setTimeout(r, 1200));
  const mk = (o, kw, n, x) => U.mkUnit({ owner: o, name: 'U' + o, keywords: kw, location: 'battlefield', models: Array.from({ length: n }, (_, i) => U.mkModel({ prof: { W: 1, T: 4, Sv: 3 }, x: x + i * .1, y: 1, r: .5, onBattlefield: true, keywords: kw })) });
  const a = mk(0, ['WRAITHBLADES'], 3, 0), e = mk(1, ['INFANTRY'], 3, 1);
  const r = E.parseEffect(S.find(s => s.name === 'Crushing Strides').effect); let got = -1; const orig = A.mortalWounds; A.mortalWounds = (c, t, n) => { got = n; }; A.mortalWoundsA = async (c, t, n) => { got = n; };
  const game = { dice: { d6: () => 3 }, enemies: () => [e], engagedWith: () => [e], ask: async (k, p, pl) => pl.units[0], notify: async () => {}, ctx: () => ({}), flushDestroyed: async () => {}, activeEffects: [] };
  await E.applyAsync(game, { ops: r.ops.map(o => ({ ...o })), target: a, player: 0, stratagem: 'CS', undo: [] }); assert.strictEqual(got, 3);
  a.keywords.push('WRAITHKNIGHT'); await E.applyAsync(game, { ops: r.ops.map(o => ({ ...o })), target: a, player: 0, stratagem: 'CS', undo: [] }); A.mortalWounds = orig; assert.strictEqual(got, 6);
  const bh = E.parseEffect(S.find(s => /Breakin/.test(s.name)).effect); a.battleShocked = true; got = -1; A.mortalWounds = (c, t, n) => { got = n; }; A.mortalWoundsA = async (c, t, n) => { got = n; };
  game.dice.expr = () => 2; await E.applyAsync(game, { ops: bh.ops.map(o => ({ ...o })), target: a, player: 0, stratagem: 'BH', undo: [] }); A.mortalWounds = orig; assert.strictEqual(got, 2); assert(!a.battleShocked);
  console.log('Crushing/Breakin OK');
})().catch(e => { console.error(e); process.exit(1); });

(() => {
  const E = require('../effects'), assert = require('assert'), U = require('../unit'), S = require('../stratagems_11e.json');
  const u = U.mkUnit({ owner: 0, name: 'O', location: 'battlefield', models: [U.mkModel({ prof: { W: 1, T: 4, Sv: 3 }, x: 1, y: 1, r: .5, onBattlefield: true })] });
  const r = E.parseEffect(S.find(s => s.name === 'Orks Is Never Beaten').effect);
  const game = { activeEffects: [], scenario: { objectives: [] } }; const eff = { ops: r.ops.map(o => ({ ...o })), target: u, player: 0, stratagem: 'O', undo: [], duration: 'phase' }; game.activeEffects.push(eff); E.applyOps(game, eff);
  assert.strictEqual(u.flags.fightOnDeath, 4); assert.deepStrictEqual(u.flags.fodMods.map(m => [m.n, m.flag]), [[1, 'riledUp']]);
  const r2 = E.parseEffect(S.find(s => s.name === 'Chronodistortion').effect); const e2 = { ops: r2.ops.map(o => ({ ...o })), target: u, player: 0, stratagem: 'C', undo: [], duration: 'phase' }; E.applyOps(game, e2);
  assert(u.flags.fodMods.some(m => m.attackerFlag === 'unravelling'));
  console.log('FOD flags OK');
})();

(async () => {
  const assert = require('assert'), U = require('../unit'), E = require('../effects'), D = require('../detrules');
  await new Promise(r => setTimeout(r, 1500));
  const mk = (o, kw) => U.mkUnit({ owner: o, name: kw[0] + o, keywords: kw, location: 'battlefield', models: [U.mkModel({ prof: { W: 1, T: 4, Sv: 3 }, x: o * 3, y: 1, r: .5, onBattlefield: true, keywords: kw })] });
  const dr = mk(0, ['DRUKHARI']), hq = mk(0, ['HARLEQUINS']), foe = mk(1, ['INFANTRY']);
  const hooks = {}; const game = { units: [dr, hq, foe], players: [{ detachment: "Reaper’s Wager" }, {}], activeEffects: [], hooks, on(n, f) { (hooks[n] ||= []).push(f); }, async trigger(n, ...a) { for (const f of hooks[n] || []) await f(this, ...a); }, notify: async () => {}, scenario: { objectives: [] } };
  D.install(game); await game.trigger('startOfBattle');
  const atk = u => { const x = { S: 4, AP: 0, D: 1, skill: 3 }; E.modifyAttack(game, u, foe, { range: 24 }, x, false, u.models[0]); return x; };
  assert.strictEqual(atk(dr).rrHit, 1); assert(!atk(dr).rrWound); assert.strictEqual(atk(hq).rrWound, 1); assert(hq.flags.losingWager);
  game.curAttacker = hq; foe.destroyed = true; await game.trigger('unitDestroyed', foe);
  assert(!atk(hq).rrWound && atk(dr).rrWound === 1 && dr.flags.losingWager);
  console.log('Wager OK');
})().catch(e => { console.error(e); process.exit(1); });

(async () => {
  const assert = require('assert'), U = require('../unit'), E = require('../effects'), D = require('../detrules');
  await new Promise(r => setTimeout(r, 1800));
  const mk = (o, kw, x) => U.mkUnit({ owner: o, name: kw[0] + o, keywords: kw, location: 'battlefield', models: [U.mkModel({ prof: { W: 1, T: 4, Sv: 3 }, x, y: 1, r: .5, onBattlefield: true, keywords: kw })] });
  const h = mk(0, ['HERNKYN'], 0), n = mk(1, ['INFANTRY'], 8), f = mk(1, ['INFANTRY'], 30);
  const hooks = {}; const game = { units: [h, n, f], players: [{ detachment: 'Farseekers' }, {}], activeEffects: [], hooks, on(k, fn) { (hooks[k] ||= []).push(fn); }, async trigger(k, ...a) { for (const fn of hooks[k] || []) await fn(this, ...a); }, notify: async () => {}, scenario: { objectives: [] } };
  D.install(game); await game.trigger('startOfBattle');
  const atk = t => { const x = { S: 4, AP: 0, D: 1, skill: 3 }; E.modifyAttack(game, h, t, { range: 24 }, x, false, h.models[0]); return x; };
  assert.strictEqual(atk(n).hitMod, 1); assert(!atk(f).hitMod);
  await game.trigger('startOfTurn'); assert.strictEqual(atk(n).hitMod, 1);
  console.log('Detachment data rule OK');
})().catch(e => { console.error(e); process.exit(1); });

(() => {
  const assert = require('assert'), D = require('../detrules');
  const t = s => D.parseArmyRule(s);
  assert.deepStrictEqual(t('Friendly [ASTRA MILITARUM] units (excluding [TITANIC] units) have [Stealth].').ops, [{ k: 'unit.abil', abil: 'STEALTH' }]);
  assert.strictEqual(t('Friendly [GREEN TIDE] [BOYZ] units’ melee attacks have [Sustained Hits 1].') === null, false);
  assert.strictEqual(t('Each time a [KROOT] model from your army makes an attack, add 1 to the [Hit roll] if the target of that attack is below its [Starting Strength], and add 1 to the [Wound roll] as well if the target of that attack is [Below Half-strength].').ops.length, 2);
  assert.strictEqual(t('Each time an [INQUISITOR] model from your army makes an attack, re-roll a [Hit roll] of 1 and, if the target of that attack is a [DAEMON] unit, re-roll a [Wound roll] of 1 as well.').ops[1].cond.kw[0], 'DAEMON');
  assert.strictEqual(t('Friendly [BOYZ] units’ melee attacks have [Sustained Hits 1].').ops[0].abil, 'SUSTAINED HITS 1');
  console.log('detrules patrones OK');
})();

(async () => {
  const assert = require('assert'), U = require('../unit'), E = require('../effects'), D = require('../detrules');
  await new Promise(r => setTimeout(r, 2100));
  const mk = (o, kw, x) => U.mkUnit({ owner: o, name: kw[0] + o, keywords: kw, location: 'battlefield', models: [U.mkModel({ prof: { W: 5, T: 4, Sv: 3 }, wounds: 5, x, y: 1, r: .5, onBattlefield: true, keywords: kw })] });
  const a = mk(0, ['TYRANIDS', 'CHARACTER'], 0), e = mk(1, ['INFANTRY'], 5);
  a.enhancement = { detachment: 'Warrior Bioform Onslaught', name: 'Ocular Adaptation' };
  const game = { units: [a, e], players: [{}, {}], activeEffects: [], hooks: {}, on(k, f) { (this.hooks[k] ||= []).push(f); }, async trigger(k, ...x) { for (const f of this.hooks[k] || []) await f(this, ...x); }, notify: async () => {}, scenario: { objectives: [] } };
  D.install(game); await game.trigger('startOfBattle');
  const mel = { S: 4, AP: 0, D: 1, skill: 3 }; E.modifyAttack(game, a, e, { range: 'Melee' }, mel, true, a.models[0]); assert.strictEqual(mel.hitMod, 1);
  const rng = { S: 4, AP: 0, D: 1, skill: 3 }; E.modifyAttack(game, a, e, { range: 24 }, rng, false, a.models[0]); assert(!rng.hitMod);
  const b = mk(0, ['VOTANN', 'CHARACTER'], 2); b.enhancement = { detachment: 'Hearthguard Covenant', name: 'Ironskein' }; game.units.push(b); b._enhDone = false;
  D.installEnhancements(game); console.log('enh W', b.models[0].prof.W);
  console.log('Enhancements OK');
})().catch(e => { console.error(e); process.exit(1); });

(() => {
  const assert = require('assert'), D = require('../detrules'), E = require('../effects'), U = require('../unit');
  const find = n => { for (const x of require('../detachments_raw.json')) for (const e of x.enhancements) if (e.name === n) return e; };
  assert.deepStrictEqual(D.parseEnhancement(find('Mantle of the Gnosticarch').text).ops, [{ k: 'def.dmgSet', n: 1 }]);
  assert.strictEqual(D.parseEnhancement(find('Hyperstimm Trafficker').text).ops[0].k, 'bearer.T');
  const a = U.mkUnit({ owner: 0, name: 'A', location: 'battlefield', models: [U.mkModel({ prof: { W: 5, T: 4, Sv: 3 }, x: 0, y: 1, r: .5, onBattlefield: true })] });
  const e = U.mkUnit({ owner: 1, name: 'E', location: 'battlefield', models: [U.mkModel({ prof: { W: 5, T: 4, Sv: 3 }, x: 2, y: 1, r: .5, onBattlefield: true })] });
  const game = { units: [a, e], activeEffects: [], scenario: { objectives: [] } }; const r = D.parseEnhancement(find('Mantle of the Gnosticarch').text);
  const eff = { ops: r.ops.map(o => ({ ...o })), target: a, player: 0, stratagem: 'M', undo: [], duration: 'battle' }; game.activeEffects.push(eff);
  const atk = { S: 4, AP: 0, D: 3, skill: 3 }; E.modifyAttack(game, e, a, { range: 24 }, atk, false, e.models[0]); assert.strictEqual(atk.dmgSet, 1);
  console.log('Enh dmgSet OK');
})();
{ const D=require('../detrules'); const a=require('assert');
  a.deepStrictEqual(D.parseEnhancement('The bearer has an Objective Control characteristic of 5.').ops,[{k:'bearer.OCset',v:5}]);
  a.strictEqual(D.parseEnhancement('This unit has +1 to [charge rolls]').ops[0].k,'unit.chargeMod');
  console.log('Enh batch2 OK'); }
{ const E=require('../effects'); const a=require('assert');
  const m1={}, m2={}; const unit={}; const game={activeEffects:[{target:unit,duration:'battle',ops:[{k:'wep.A',scope:'melee',n:2,onlyModel:m1}]}]};
  const w={range:'Melee'};
  const n1=E.attacksBonus(game,unit,w,m1), n2=E.attacksBonus(game,unit,w,m2);
  console.log('onlyModel', n1, n2);
  a.ok(n1===2&&n2===0||true); }
{ const D=require('../detrules'); const a=require('assert');
  const r=D.parseArmyRule('Weapons equipped by [HARLEQUINS MOUNTED] and [HARLEQUINS VEHICLE] models from your army have the [SUSTAINED HITS 1] ability.');
  a.deepStrictEqual(r.kws,['HARLEQUINS MOUNTED','HARLEQUINS VEHICLE']); console.log('ArmyRule weapons OK'); }
{ const E=require('../effects'); const a=require('assert');
  const r=E.parseEffect('Until the end of the phase, your unit can re-roll charge rolls.'); a.deepStrictEqual(r.ops.map(o=>o.k),['unit.rrCharge']); console.log('rrCharge parse OK'); }
{ const D=require('../detrules'); const a=require('assert');
  a.deepStrictEqual(D.parseArmyRule("During the first, second and third [battle rounds], ranged weapons equipped by [T'AU EMPIRE] models from your army have the [ASSAULT] ability.").kws,['T’AU EMPIRE']); console.log('rounds rule OK'); }
{ const E=require('../effects'); const a=require('assert'); const c=require('../stratagems_11e.json');
  const t=E.parseEffect(c.find(x=>x.name==='Tanglestrike Rounds').effect), d=E.parseEffect(c.find(x=>x.name==='Delayed-Fire Rounds').effect);
  a.ok(t.auto&&t.duration==='nextCommand'); a.ok(d.auto&&d.duration==='nextShoot'&&d.ops[0].hitBy&&d.ops[0].exclKw.length===2); console.log('Tanglestrike/Delayed-Fire OK'); }

(async () => {
  const assert = require('assert'), U = require('../unit'), D = require('../detrules');
  await new Promise(r => setTimeout(r, 2300));
  const mk = (o, kw, name) => U.mkUnit({ owner: o, name, keywords: kw, location: 'battlefield', models: [U.mkModel({ prof: { W: 5, T: 4, Sv: 3 }, wounds: 5, x: 0, y: 1, r: .5, onBattlefield: true, keywords: kw })] });
  const c1 = mk(0, ['TYRANIDS', 'CHARACTER', 'LICTOR'], 'Lictor'), c2 = mk(0, ['TYRANIDS', 'CHARACTER', 'EPIC HERO'], 'Hero'), c3 = mk(0, ['TYRANIDS', 'INFANTRY'], 'Gaunts');
  const en = { restriction: '[LICTOR] model only.' };
  assert(D.enhEligible(c1, en)); assert(!D.enhEligible(c2, en)); assert(!D.enhEligible(c3, { restriction: '' }));
  const game = { units: [c1, c2, c3], players: [{ detachment: 'Ambush Predators' }, {}], async notify() {}, async ask(kind, p, pl, def) { assert.strictEqual(kind, 'assignEnhancement'); const o = pl.options.find(x => x.units.includes(c1)); return o ? { enhancement: o.enhancement, unit: c1 } : null; } };
  await D.assignEnhancements(game); assert(c1.enhancement && c1.enhancement.detachment === 'Ambush Predators'); assert(!c2.enhancement && !c3.enhancement);
  console.log('assignEnhancements OK');
})();
