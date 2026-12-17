'use strict';
const U = require('./unit'), G = require('./geom'), A = require('./attack'), M = require('./moves');
const { Game } = require('./game');
const P = Game.prototype;
P.unitDist = function (a, b) { let d = Infinity; for (const m of U.alive(a)) for (const o of U.alive(b)) if (m.onBattlefield && o.onBattlefield) d = Math.min(d, G.hdist(m, o)); return d; };
const mvOf = m => { if (m.unit && m.unit.flags && m.unit.flags.ignoreMoveMods && m.M0 != null) return m.M0;   // «ignore modifiers to M»: característica de la hoja de datos, sin bonos, penalizaciones ni valores fijados
  let b = (m.unit && m.unit.flags && m.unit.flags.moveBonus) || 0; if (b < 0 && m.unit.flags.ignoreNegMods) b = 0; if (m.unit && m.unit.flags && m.unit.flags.moveSet) return m.unit.flags.moveSet; { const v = require('./unit').cstat(m, 'M') + b; return m.unit && m.unit.flags && m.unit.flags.moveHalf ? Math.ceil(v / 2) : v; } };   // Tanglebomb Bolas: mitad del Move (redondeo hacia arriba)   // Siege Crawler: se pueden ignorar modificadores (ignorar los negativos nunca perjudica)
const isFly = (u, m) => U.modelKw(m).includes('FLY') || false;
// ---- 09 Fase de movimiento -----
P.phase_movement = async function (p) {
  for (const x of this.units.filter(z => z.location === 'battlefield' && U.alive(z).length)) this.tf(x).engagedAtMoveStart = new Set(this.engagedWith(x));   // «within Engagement Range at the start of the phase» (Lethal Ruse)
  await this.trigger('startOfMovement', p);                                          // 09.01
  const pending = () => this.mine(p).filter(u => !this.tf(u).selectedToMove && u.location !== 'gone');
  if (this.operateHatchways) await this.operateHatchways(p, 'start');                 // Boarding Actions: Expert Breacher (inicio de Move Units)
  // 09.02: hasta que todas las unidades hayan sido seleccionadas (incluidas reservas y embarcadas)
  while (pending().length) {
    const opts = pending();
    const u = await this.ask('selectUnitToMove', p, { units: opts }, () => opts[0]);
    if (!u || !opts.includes(u)) continue;
    this.tf(u).selectedToMove = true;
    const types = this.eligibleMoveTypes(u, p);
    const type = await this.ask('selectMoveType', p, { unit: u, types }, () => 'stationary');
    if (this.baOnMoveType) await this.baOnMoveType(u, types.includes(type) ? type : 'stationary', p);
    await this.doMove(u, types.includes(type) ? type : 'stationary', p);
  }
  if (this.operateHatchways) await this.operateHatchways(p);                           // Boarding Actions: Operating Hatchways (final de Move Units)
  await this.offerStratagemWindow('movement.endOppCheck', p, {});
  const opp = 1 - p; await this.offerStratagemWindow('movement.endOpp', opp, {});    // Rapid Ingress / Fire Overwatch (fin del mov. del oponente)
  await this.trigger('endOfMovement', p);                                            // 09.03
};
P.eligibleMoveTypes = function (u, p) {
  const t = ['stationary'];
  if (u.flags && u.flags.mustRemainStationary) return t;   // «must Remain Stationary this turn» (Not One Backwards Step)
  if (U.unitHas(u, 'AIRCRAFT')) { if (u.location === 'reserves') t.push('ingress'); return t; } // 23.02
  if (u.location === 'battlefield') {
    const engNoAir = this.engagedNoAir(u).length > 0;
    if (!engNoAir) { t.push('normal'); if (!this.bioMinefield(u)) t.push('advance'); }   // Bio-Minefield: no puede iniciar un avance a 6" de la unidad enemiga                                  // 09.05/09.06 (23.02: solo AIRCRAFT no impide)
    if ((this.engagedWith(u).filter(e => !U.unitHas(e, 'AIRCRAFT')).length || engNoAir) && !(u.flags.noFallBackFn && u.flags.noFallBackFn())) t.push('fallback'); // 09.07 (+Black Rage)
  }
  if (u.location === 'battlefield' && !this.engaged(u) && this.hasPulseJet(u)) t.push('pulsejet');   // Pulse Jet: "In your Movement phase, when this unit is selected to move, if this unit is unengaged, this unit can make a pulse jet move."
  if (u.location === 'embarked' && this.canDisembark(u)) t.push('disembark');
  if (u.location === 'reserves' && this.canIngress(u)) t.push('ingress');
  return t;
};
P.bioMinefield = function (u) { return this.units.find(e => e.owner !== u.owner && e.flags && e.flags.bioMinefield && e.location === 'battlefield' && U.alive(e).length && this.unitDist(u, e) <= (e.flags.bioMinefield === true ? 6 : e.flags.bioMinefield) + 1e-9) || null; };   // Bio-Minefield 6" / Putrefying Stink 9"
P.doMove = async function (u, type, p) {
  if (type === 'fallback' && this.fallbackGaze && (await this.fallbackGaze(u, p)) === 'stationary') type = 'stationary';
  if (['normal', 'advance', 'fallback'].includes(type)) await this.trigger('unitSelectedToMove', u, type, p);
  switch (type) {
    case 'stationary': this.tf(u).stationary = true; await this.trigger('unitRemainedStationary', u, p); return true;                   // 09.04
    case 'normal': return this.moveNormal(u, p);
    case 'advance': return this.moveAdvance(u, p);
    case 'fallback': return this.moveFallback(u, p);
    case 'pulsejet': return this.pulseJetMove(u, p);
    case 'disembark': return this.disembarkMove(u, p);
    case 'ingress': { const ia = u.flags.ingressAway; const ok = await this.ingressMove(u, p, ia ? { awayDist: ia.dist } : {}); if (ok && ia) delete u.flags.ingressAway; return ok; }   // Teleportation Matrix: debe quedar a más de N" de todos los enemigos
  }
};
// Distancias máximas por modelo (apéndice "Different Move Characteristics")
P.maxMove = function (u, base, skies) { return m => Math.max(0, mvOf(m) + (base.add || 0) - (skies ? (m.mods.hover || U.unitHas(u, 'HOVER') ? 0 : 2) : 0)); };
async function askPlan(g, u, p, type, extra) {
  const plan = await g.ask('moveUnit', p, { unit: u, type, ...extra }, () => null); return plan;
}
P.takeToSkies = async function (u, p) {
  if (!u.models.some(m => U.modelKw(m).includes('FLY'))) return false;                // 21.03: unidades FLY
  return !!(await this.ask('takeToSkies', p, { unit: u }, () => false));
};
// 09.05
P.moveNormal = async function (u, p) {
  await this.offerStratagemWindow('movement.ownMoveSelected', p, { unit: u, active: p, ownMove: 'normal' });   // «cuando una unidad amiga es elegida para mover» (Untrammelled Ferocity)
  await this.trigger('unitNormalMoving', u, p);
  const skies = await this.takeToSkies(u, p); const flying = skies;
  const spec = { maxFor: m => Math.max(0, mvOf(m) + (u.flags.normalMoveBonus || 0) - (skies && !U.unitHas(u, 'HOVER') ? 2 : 0)), fly: () => flying, passMVEnemies: true,
    after: () => this.engagedNoAir(u).length ? 'Tras mover, la unidad debe estar sin enganchar' : null };
  const ok = await this.runMove(u, p, 'normal', spec, { skies });
  if (ok) this.tf(u).moved = true; return ok;
};
// 09.06
P.moveAdvance = async function (u, p) {
  await this.offerStratagemWindow('movement.ownMoveSelected', p, { unit: u, active: p, ownMove: 'advance' });   // "cuando una unidad amiga es elegida para avanzar"
  await this.trigger('unitAdvancing', u, p);
  if (u._advReplaced) { u._advReplaced = false; const f = this.tf(u); f.moved = true; f.advanced = true; return true; }   // Shokk Tunnel: se recoloca en lugar de hacer el movimiento de avance (cuenta como que ha avanzado)
  let roll = u.flags.noAdvRoll ? [0] : [this.dice.d6()]; const rr = u.flags.noAdvRoll ? null : await this.rerollOffer('advance', p, { rolls: roll, unit: u }); if (rr) roll = rr;  // Command Re-roll (sin tirada si un efecto la sustituye)
  if (u.flags.advReroll && !u.flags.noAdvRoll && await this.ask('rerollAdvance', p, { unit: u, roll: roll[0] }, () => roll[0] <= 2)) { const r0 = roll[0]; roll = [this.dice.d6()]; await this.notify(`${u.name}: repite la tirada de avance (${r0}) → ${roll[0]}.`, p); }   // efecto: 'you can re-roll Advance rolls'
  if (u.flags.advSix && !u.flags.noAdvRoll && roll[0] < 6 && await this.ask('advanceSix', p, { unit: u, roll: roll[0] }, () => true)) { roll = [6]; await this.notify(`${u.name}: cambia su tirada de avance a 6.`, p); }
  if (u.flags.halveRolls) roll = [Math.ceil(roll[0] / 2)];   // «halve Advance rolls» (se divide antes de sumar modificadores; se redondea hacia arriba)
  if (u.flags.advBonus) roll = [roll[0] + u.flags.advBonus];
  if (u.flags.advRollBonus && !(u.flags.advRollBonus < 0 && u.flags.ignoreNegMods)) roll = [roll[0] + u.flags.advRollBonus];
  await this.notify(`${u.name}: tirada de avance = ${roll[0]}.`, p);
  const skies = await this.takeToSkies(u, p);
  const spec = { maxFor: m => (u.flags.advNoMax ? 1e9 : Math.max(0, mvOf(m) + roll[0] - (skies && !U.unitHas(u, 'HOVER') ? 2 : 0))), fly: () => skies, passMVEnemies: true,
    after: () => this.engagedNoAir(u).length ? 'Tras mover, la unidad debe estar sin enganchar' : (this.bioMinefield(u) ? 'No puede terminar un movimiento de avance cerca de esa unidad enemiga (Bio-Minefield 6" / Putrefying Stink 9")' : (u.flags.advAfterFn ? u.flags.advAfterFn(this, u) : null)) };
  const ok = await this.runMove(u, p, 'advance', spec, { roll: roll[0], skies });
  if (ok) { const f = this.tf(u); f.moved = true; f.advanced = true; } return ok;   // no elegible para declarar carga ni iniciar acciones
};
// Special Move Types — PULSE JET MOVE (Orks)
P.hasPulseJet = function (u) { const sh = (u.sheet && u.sheet.rules) || {}; return (sh.abilities || []).some(a => /^pulse jet$/i.test(String(a.name))) && (!this.hasThrottle || !this.hasThrottle(u) || u.flags.throttle === 'Pulse Jet'); };
P.pulseJetMove = async function (u, p) {
  let roll = this.dice.d6();                                                           // BEFORE MOVING: pulse roll (one D6)
  await this.notify(`${u.name}: PULSE JET MOVE — tirada de pulso ${roll} → distancia máxima ${roll + 18}".`, p);
  const spec = { maxFor: () => roll + 18, ignoreVert: true, passAllModels: true, passTerrain: true,        // WHILE MOVING
    after: () => this.engaged(u) ? 'Tras un Pulse Jet Move la unidad debe estar sin enganchar' : null };    // AFTER MOVING: must be unengaged
  const ok = await this.runMove(u, p, 'pulsejet', spec, { roll });
  if (ok) {
    const f = this.tf(u); f.moved = true; f.noCharge = true; f.noAction = true;                       // hasta fin de turno: no elegible para declarar carga ni iniciar acción
    const eff = { ops: [{ k: 'def.mod', stat: 'to hit', n: -1 }], target: u, player: p, stratagem: 'Pulse Jet Move', undo: [], duration: 'nextCommand', turn: this.turn };   // hasta el inicio de tu próximo turno: -1 para impactar
    this.activeEffects = this.activeEffects || []; this.activeEffects.push(eff); require('./effects').applyOps(this, eff);
  }
  return ok;
};
// 09.07
P.moveFallback = async function (u, p) {
  await this.offerStratagemWindow('movement.ownMoveSelected', p, { unit: u, active: p, ownMove: 'fallback' });   // "cuando una unidad amiga es elegida para retirarse"
  for (const o of this.engagedWith(u).map(x => x.owner).filter((v, i, a) => a.indexOf(v) === i)) await this.offerStratagemWindow('movement.fallBackSelected', o, { active: p, mover: u });   // "cuando una unidad enemiga enganchada es elegida para retirarse"
  if (this.engagedWith(u).some(e => e.flags.mireslick) && !(U.unitHas(u, 'MONSTER') || U.unitHas(u, 'VEHICLE'))) {   // Mireslick: test de Liderazgo; si falla, permanece inmóvil
    const lr = U.leadershipRoll(u, this.dice); await this.notify(`${u.name}: Mireslick, test de Liderazgo ${lr.roll} → ${lr.success ? 'superado' : 'fallido: debe permanecer inmóvil esta fase'}.`, p);
    if (!lr.success) { this.tf(u).stationary = true; return true; }
  }
  { const gt = this.engagedWith(u).filter(e => e.flags.graspingTendrils); if (gt.length && !U.unitHas(u, 'TITANIC') && await this.ask('useOncePerBattle', gt[0].owner, { unit: gt[0], ability: 'Grasping Tendrils', text: `Tira 1D6: con 3+, ${u.name} debe permanecer inmóvil en lugar de retirarse.` }, () => true)) {   // Grasping Tendrils
    const r = this.dice.d6(); await this.notify(`Grasping Tendrils: D6 = ${r}${r >= 3 ? ` → ${u.name} debe permanecer inmóvil.` : ' → sin efecto.'}`, gt[0].owner); if (r >= 3) { this.tf(u).stationary = true; return true; } } }
  const auraD = this.units.filter(e => e.owner !== u.owner && e.flags.forceDesperateRange && e.location === 'battlefield' && U.alive(e).length && this.unitDist(u, e) <= e.flags.forceDesperateRange + 1e-9 && !(e.flags.forceDesperateExcl && e.flags.forceDesperateExcl.some(k => U.unitKeywords(u).has(k))));   // Enfeebling Miasma (aura 6")
  const forcedDesperate = !!u.flags.mustDesperate || auraD.length > 0 || this.engagedWith(u).some(e => e.flags.forceDesperateOnEnemies && !(e.flags.forceDesperateExcl && e.flags.forceDesperateExcl.some(k => U.unitKeywords(u).has(k))));        // efecto: el enemigo enganchado debe usar escape desesperado
  const canOrdered = !u.battleShocked && !forcedDesperate;
  let mode = 'desperate';
  if (canOrdered) mode = await this.ask('fallbackMode', p, { unit: u, modes: ['ordered', 'desperate'] }, () => 'ordered'); // el escape desesperado no es obligatorio
  const fortF = this.fortEngaged(u);
  if (mode === 'desperate' && fortF && fortF.exempt === 'CLOSE-QUARTERS' && !u.battleShocked) await this.notify(`${u.name}: Fortification, tiradas de peligro superadas automáticamente.`, p);
  else if (mode === 'desperate' && fortF && u.battleShocked && fortF.exempt === 'PISTOL') await this.notify(`${u.name}: Fortification, sin tiradas de peligro por retirarse en battle-shock.`, p);
  else if (mode === 'desperate' && (u.flags.desperateAuto || (u.flags.mtm && u.flags.mtm.autoDesp))) await this.notify(`${u.name}: las tiradas de peligro del escape desesperado se superan automáticamente (la tirada de battle-shock se hace igualmente).`, p);
  else if (mode === 'desperate') {
    const h = await A.hazardRollsA(this.ctx(), u, U.alive(u).length, (u.battleShocked && (u.flags.hazMinusSelf || (this.engagedWith(u).some(e => e.flags.hazardMinusShocked) || auraD.some(e => e.flags.hazardMinusShocked)))) ? -1 : 0, !!u.flags.rrDesperate);                       // peligro por cada modelo
    { const ex = this.engagedWith(u).filter(e => e.flags.extraHazardVs && e.flags.extraHazardVs.kws.some(k => U.unitKeywords(u).has(k)) && U.unitKeywords(e).has(e.flags.extraHazardVs.forKw));   // Where D'Ya Fink You're Going?: «three additional hazard rolls for each BEAST SNAGGA unit it is engaged with»
      if (ex.length) { const nEx = ex.reduce((s, e) => s + e.flags.extraHazardVs.n, 0), md = u.battleShocked && ex.some(e => e.flags.extraHazardVs.minusShocked) ? -1 : 0; const h2 = await A.hazardRollsA(this.ctx(), u, nEx, md, false); await this.notify(`${u.name}: ${nEx} tiradas de peligro adicionales ${h2.rolls.join(',')} → ${h2.mortal} herida(s) mortal(es).`, p); await this.flushDestroyed(); if (!U.alive(u).length) return false; } }
    await this.notify(`${u.name}: escape desesperado, tiradas de peligro ${h.rolls.join(',')} → ${h.mortal} herida(s) mortal(es).`, p);
    await this.flushDestroyed();
    if (!U.alive(u).length) return false;
  }
  const mt = u.flags.mtm, mtmAll = !!(mt && mt.models && !(mt.excl && mt.excl.length) && !mt.enemyOnly && (!mt.types || mt.types.includes('fallback')));
  const skies = await this.takeToSkies(u, p);
  const spec = { maxFor: m => Math.max(0, mvOf(m) - (skies && !U.unitHas(u, 'HOVER') ? 2 : 0)), fly: () => skies, passEnemy: () => mode === 'desperate' || mtmAll, passMVEnemies: true,   // 09.07.02 (v1.7): con una habilidad que permite atravesar todo tipo de modelos no hace falta elegir escape desesperado para atravesar enemigos
    after: () => this.engagedNoAir(u).length ? 'Tras mover, la unidad debe estar sin enganchar' : null };
  const ok = await this.runMove(u, p, 'fallback', spec, { mode, skies });
  if (ok) {
    const f = this.tf(u); f.moved = true; f.fellBack = true;                         // no elegible para disparar, cargar ni acciones
    await this.trigger('unitFellBack', u, p);
    if (mode === 'desperate' && !u.battleShocked) {   // FAQ v1.7: superar automáticamente el Desperate Escape test NO supera la tirada de battle-shock
      const r = U.battleShockRoll(u, this.dice); await this.notify(`${u.name}: battle-shock tras escape desesperado ${r.roll} → ${r.success ? 'superada' : 'fallada'}.`, p); }
  }
  return ok;
};
// Ejecución genérica de un movimiento con reintentos/cancelación
P.offerEmbark = async function (u, p) {
  if (u.location !== 'battlefield' || this.tf(u).setUp) return false;
  const ts = this.units.filter(t => t.owner === p && t.location === 'battlefield' && t.capacity && this.canEmbark(u, t));
  if (!ts.length) return false; const t = await this.ask('embark?', p, { unit: u, options: ts }, () => null);
  if (t && ts.includes(t)) { await this.embark(u, t); return true; } return false;
};
// SUPER-HEAVY WALKER (regla de ejército Imperial/Chaos Knights, 11ª): atravesar modelos (salvo TITANIC) y terreno de hasta 4"; puede mover dentro de Engagement Range pero no acabar en él;
// si atraviesa terreno de más de 4" → tras mover, D6: 1 = Battle-shocked.
P.superHeavyPrep = async function (u, p, spec) {
  const sh = (u.sheet && u.sheet.rules) || {}, core = (sh.core || []).some(a => /^super-heavy walker/i.test(a)), ab = (sh.abilities || []).some(a => /^super-heavy walker/i.test(String(a.name)));
  const ts = (sh.abilities || []).some(a => /^titanic strides$/i.test(String(a.name)));   // Titanic Strides (Wraithknight…): misma regla que Super-Heavy Walker, incluido terreno de más de 4" con D6
  if (!core && !ab && !ts) return () => {};
  if (u.flags.imperiousAdvance) return () => {};   // Imperious Advance: la habilidad Super-heavy Walker no se aplica mientras dure el Estratagema
  // 24.35: antes de mover se puede elegir que todos los modelos tengan MOBILE hasta el fin del movimiento (atraviesan terreno denso); al acabar, D6: 1 = battle-shocked
  const mobile = (core || ts) ? !!(await this.ask('superHeavyMobile', p, { unit: u }, () => false)) : false;
  U.alive(u).forEach(m => { m.mods.superHeavy = true; if (mobile) m.mods.shTall = true; });
  spec.passEnemyModel = em => !U.modelKw(em).includes('TITANIC') && !U.unitHas(em.unit, 'TITANIC'); delete u.flags.shTallCrossed;
  return async () => { delete u.flags.shTallCrossed; U.alive(u).forEach(m => { delete m.mods.shTall; }); if (mobile) { const r = this.dice.d6(), mw = r === 1 && !ts; await this.notify(`${u.name}: SUPER-HEAVY WALKER (MOBILE hasta el fin del movimiento) → D6 = ${r}${r === 1 ? (mw ? ': sufre D3 heridas mortales (errata v1.7 de 24.35)' : ': queda en battle-shock') : ''}.`, p); if (r === 1) { if (mw) { const n = this.dice.d3(); await this.notify(`${u.name} sufre ${n} heridas mortales.`, p); await require('./attack').mortalWoundsA(this.ctx(), u, n); await this.flushDestroyed(); } else u.battleShocked = true; } } };
};
P.runMove = async function (u, p, type, spec, extra = {}) {
  spec.moveType = type;
  const done = ['normal', 'advance', 'fallback'].includes(type) ? await this.superHeavyPrep(u, p, spec) : null;
  const bmh = (type === 'normal' && this.baMoveHatchBefore) ? await this.baMoveHatchBefore(u, p, spec) : null;   // BA: operar un Hatchway durante el movimiento
  const starts = new Map(U.alive(u).map(m => [m, { x: m.x, y: m.y }]));
  if (u.flags.mtm && u.flags.mtm.tallRisk) delete u.flags.shTallCrossed;
  const ok = await this._runMove(u, p, type, spec, extra);
  if (this.baBreakFinish) await this.baBreakFinish(u, p, ok, starts);
  if (u.flags.baGhostMove) u.flags.baGhostMove = false;   // «The next time your unit is selected to move this phase»
  if (ok && bmh) await this.baMoveHatchAfter(u, p, starts, bmh);
  if (ok && this.baAfterMoveFns && this.baAfterMoveFns.length) for (const fn of this.baAfterMoveFns) await fn(this, u, p, type, starts);   // BA: mejoras/reglas tras mover (p. ej. cerrar Hatchways atravesados)
  if (ok && u.flags.mtm && u.flags.mtm.tallRisk && u.flags.shTallCrossed && ['normal', 'advance', 'fallback'].includes(type)) { delete u.flags.shTallCrossed; const r = this.dice.d6(); await this.notify(`${u.name}: ha atravesado terreno de más de 4" de altura → D6 = ${r}${r === 1 ? ': queda en battle-shock' : ''}.`, p); if (r === 1) u.battleShocked = true; }
  try {   // unidades enemigas sobre las que pasó este movimiento (registro para efectos "moved over")
    const G = require('./geom'); const over = new Set();
    if (ok) for (const m of U.alive(u)) { const s0 = starts.get(m); if (!s0) continue; for (let i = 0; i <= 8; i++) { const t = i / 8, c = { ...m, x: s0.x + (m.x - s0.x) * t, y: s0.y + (m.y - s0.y) * t }; for (const e of this.enemies(p)) if (e.location === 'battlefield' && !over.has(e) && U.alive(e).some(em => G.hdist(c, em) <= 0)) over.add(e); } }
    u.flags.movedOver = [...over];
  } catch (e) { u.flags.movedOver = []; }
  if (done) await done();
  if (ok && u.flags.moveMW && ['normal', 'advance', 'fallback'].includes(type) && U.alive(u).length) {   // Delayed-Fire Rounds
    const rolls = U.alive(u).map(() => this.dice.d6()), n = Math.min(6, rolls.filter(r => r === 1).length);
    await this.notify(`${u.name} se mueve bajo Delayed-Fire: ${rolls.join(',')} → ${n} heridas mortales.`, 1 - u.owner);
    if (n) { await require('./attack').mortalWoundsA(this.ctx(), u, n); await this.flushDestroyed(); }
  }
  if (ok && ['normal', 'advance', 'fallback'].includes(type)) await this.offerEmbark(u, p);
  if (ok && this.phase === 'movement' && ['normal', 'advance', 'fallback'].includes(type)) await this.offerStratagemWindow('movement.afterOwnMove', p, { unit: u, active: p, ownMove: type });
  if (ok && this.phase === 'movement' && type === 'fallback') await this.offerStratagemWindow('movement.afterOwnFallBack', p, { unit: u, active: p });
  if (ok && this.phase === 'movement' && ['normal', 'advance', 'fallback'].includes(type)) await this.offerStratagemWindow('movement.afterEnemyMove', 1 - p, { active: p, mover: u, moveType: type });
  return ok;
};
P._runMove = async function (u, p, type, spec, extra = {}) {
  for (let tries = 0; tries < 5; tries++) {
    const plan = await askPlan(this, u, p, type, { max: U.alive(u).map(m => ({ id: m.id, max: spec.maxFor(m) })), ...extra });
    if (!plan) return false;                                                        // el jugador decide no mover (la unidad no hace ese movimiento)
    const r = M.tryMove(this, u, plan, spec);
    if (r.ok) { await this.trigger('unitMoved', u, type); return true; }
    await this.notify('Movimiento no válido: ' + r.errors.join('; '), p);
  }
  return false;
};

{ const _o = P.runMove; P.runMove = async function (...a) { const prev = this._actor, u = a[0]; if (u && u.models) this._actor = u; try { return await _o.apply(this, a); } finally { this._actor = prev; } }; }   // unidad que actúa (origen de heridas mortales)
{ const _mf = P.moveFallback; P.moveFallback = async function (u, p) {   // Shambling Onslaught (BA): «After that enemy unit ends that Fall Back move, if your unit is not within Engagement Range of one or more enemy units, your unit can make a Normal move»
  const r = await _mf.call(this, u, p); const jobs = (this.pendingAfterFB || []).filter(j => j.foe === u); this.pendingAfterFB = (this.pendingAfterFB || []).filter(j => j.foe !== u);
  for (const j of jobs) { if (!U.alive(j.unit).length || j.unit.location !== 'battlefield') continue;
    if (this.engaged(j.unit)) { await this.notify(`${j.name}: ${j.unit.name} está en Engagement Range de unidades enemigas; no puede hacer el movimiento normal.`, j.player); continue; }
    const f = this.tf(j.unit), keep = { moved: f.moved, advanced: f.advanced, fellBack: f.fellBack };
    await this.notify(`${j.name}: ${j.unit.name} puede hacer un movimiento normal.`, j.player);
    await this.runMove(j.unit, j.player, 'normal', { maxFor: m => m.prof.M, passMVEnemies: true, after: () => (this.engagedNoAir && this.engagedNoAir(j.unit).length) ? 'Tras mover, la unidad debe quedar sin enganchar' : null }, { mode: 'normal', skies: false });
    Object.assign(f, keep); }
  return r; }; }
module.exports = {};
