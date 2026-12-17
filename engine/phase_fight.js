'use strict';
const U = require('./unit'), G = require('./geom'), A = require('./attack'), M = require('./moves'), T = require('./terrain'), W = require('./weapons');
const { Game } = require('./game'); const P = Game.prototype;
const isMelee = w => w.range === 'Melee' || w.range === 'melee';
const nearestTarget = (m, targets) => Math.min(...targets.flatMap(t => U.alive(t).map(o => G.hdist(m, o))));
const baseContact = (m, others) => others.some(u => U.alive(u).some(o => G.hdist(m, o) <= 1e-6));
// ===== 11 Fase de carga =====
P.phase_charge = async function (p) {
  await this.trigger('startOfCharge', p);                                            // 11.01
  for (;;) {
    const opts = this.bf(p).filter(u => this.canDeclareCharge(u));
    if (!opts.length) break;
    const u = await this.ask('selectUnitToCharge', p, { units: opts, canStop: true }, () => null); if (!u || !opts.includes(u)) break;
    await this.resolveCharge(u, p, {});
  }
  await this.offerStratagemWindow('charge.endOpp', 1 - p, {});                      // Heroic Intervention (fin de la carga del oponente)
  await this.trigger('endOfCharge', p);                                              // 11.03
};
P.canDeclareCharge = function (u, o = {}) {
  const f = this.tf(u); if (u.location !== 'battlefield' || f.declaredCharge && !o.heroic) return false;
  if (U.unitHas(u, 'AIRCRAFT')) return false;                                        // 23.04
  if (!this.enemies(u.owner).some(e => this.unitDist(u, e) <= 12)) return false;     // a 12" de enemigos
  if (this.engaged(u)) return false;
  const EF = require('./effects'); if ((f.advanced && !EF.eligible(u, 'declare a charge', 'advanced')) || (f.fellBack && !EF.eligible(u, 'declare a charge', 'fellback')) || f.noCharge) return false;
  if (f.actionStarted) return false;                                                  // 16.01: iniciar acción => no elegible para cargar
  return true;
};
// 11.02: declarar, tirada de carga, intento
P.resolveCharge = async function (u, p, o = {}) {
  this.tf(u).declaredCharge = true;
  await this.trigger('beforeChargeRoll', u, p);
  const skies = await this.takeToSkies(u, p);   // 21.03 + FAQ v1.7: se declara ANTES de tirar los dados de carga; −2" a la distancia máxima, y los modelos vuelan
  let roll = [this.dice.d6(), this.dice.d6()];
  if (this.actOfFaith) { const ch = await this.actOfFaith('charge', p, { rolls: roll, unit: u }); if (ch) roll = ch; }   // Acts of Faith: sustituye un dado
  // Efectos que permiten repetir la tirada de carga (sin coste): una tirada nunca se repite más de una vez
  let freeRR = false;
  let tfOn = false; if (u.flags.tfOffer) { delete u.flags.tfOffer; tfOn = await this.ask('useUnitAbility', p, { unit: u, ability: 'Tireless Fervour', text: `${u.name}: al declarar la carga puedes usar esta parte: repetir la tirada de carga, pero deberá terminar la carga enganchada con una unidad enemiga enganchada con una unidad CHARACTER amiga.` }, () => false); }   // Tireless Fervour
  if (u.flags.rrCharge || tfOn || (this.rrChargeFns || []).some(f => f(u)) || (u.flags.rrAgile && u.flags.agilePhase === this.turn + ':' + this.phase)) { const yes = await this.ask('rerollCharge', p, { unit: u, rolls: roll }, () => roll[0] + roll[1] < 7); if (yes) { roll = [this.dice.d6(), this.dice.d6()]; freeRR = true; await this.notify(`${u.name} repite la tirada de carga: ${roll.join('+')}.`, p); } }
  // Command Re-roll: la tirada de carga se repite entera
  const want = !freeRR && await this.ask('commandRerollCharge', p, { unit: u, rolls: roll }, () => false);
  if (want) { const def = this.stratagems.find(s => s.name === 'COMMAND RE-ROLL'); const strat = require('./strat'); if (def && this.players[p].cp >= def.cp && strat.canTarget(this, p, u, def.name)) { await strat.use(this, p, def, u, null, {}); roll = [this.dice.d6(), this.dice.d6()]; } }
  let _baT = [];
  const calcMax = r => { let m = r[0] + r[1]; if (this.baChargeMod) m += this.baChargeMod(u, _baT); for (const f of (this.baChargeModFns || [])) m += f(u, _baT) || 0; if (u.flags.halveRolls) m = Math.ceil(m / 2); if (o.cap6) m = Math.min(6, m);                      // Into the Fray
    if (o.modifier) m += o.modifier;
    if (u.flags.chargeMod && !(u.flags.chargeMod < 0 && u.flags.ignoreNegMods)) m += u.flags.chargeMod;
    { const hs = u.flags.baHiveSight; if (hs && hs.tag === this.turn + ':' + this.phase && (_baT || []).includes(hs.enemy)) m += 1; }   // Hive Sight: +1 si el enemigo elegido es objetivo de la carga
    if (u.flags.chargeDyn) m += u.flags.chargeDyn(this, u); if (skies && !U.unitHas(u, 'HOVER')) m = Math.max(0, m - 2); return m; };
  let max = calcMax(roll), rerolled = freeRR || !!want;   // bonificadores dinámicos (From All Sides)                                       // efectos activos (-N a las tiradas de carga)
  await this.notify(`${u.name} declara una carga: tirada ${roll.join('+')} = ${max}".`, p);
  // 11.04 BEFORE MOVING: seleccionar objetivos de carga
  const radius = o.targetRange ?? 12;
  o.onlyTargets && (o._only = new Set(o.onlyTargets));
  const canTarget = e => (!U.unitHas(e, 'AIRCRAFT') || U.alive(u).some(m => U.modelKw(m).includes('FLY'))) && this.unitDist(u, e) <= radius && this.unitDist(u, e) <= max + 2 + 1e-9 && (!o.leap || this.tf(e).charged) && (!o.onlyFellBack || this.tf(e).fellBack) && (!this.scenario.boarding || (u.flags.baHiveSight && u.flags.baHiveSight.enemy === e && u.flags.baHiveSight.tag === this.turn + ':' + this.phase) || (u.flags.baQuarrySet && u.flags.baQuarrySet.has(e)) || (u.flags.baHuntFn && u.flags.baHuntFn(e)) || U.alive(u).some(m => U.alive(e).some(t2 => require('./terrain').visible(m, t2, this.env()))));   // Boarding Actions: solo se puede cargar a una unidad visible
  const poss = this.enemies(p).filter(e => canTarget(e) && !(this.baChargeBlocked && this.baChargeBlocked(u, e)) && (!o._only || o._only.has(e)) && (!u.flags.chargeOnly || u.flags.chargeOnly.has(e)) && !this.targetBanned(u, e, 'charge'));
  if (!poss.length) { await this.notify('Carga fallida: sin objetivos posibles.', p); return false; }
  const ts = await this.ask('selectChargeTargets', p, { unit: u, options: poss, max }, () => [poss[0]]);
  const targets = (ts || []).filter(t => poss.includes(t)); if (!targets.length) return false;
  _baT = targets; max = calcMax(roll);
  { const so = u.flags.surgeElig; if (so && so.turn === this.turn) { const fl = this.tf(u), EF = require('./effects'), saved = u.flags.elig; u.flags.elig = (saved || []).filter(o => o !== so.a && o !== so.b);
      const needs = (fl.advanced && !EF.eligible(u, 'declare a charge', 'advanced')) || (fl.fellBack && !EF.eligible(u, 'declare a charge', 'fellback')); u.flags.elig = saved;
      if (needs && !targets.some(e => this.units.some(x => x.owner === p && x.location === 'battlefield' && U.alive(x).length && (U.unitKeywords(x).has('EMPEROR’S CHILDREN') || U.unitKeywords(x).has("EMPEROR'S CHILDREN")) && this.engagedWith(x).includes(e)))) { await this.notify(`Sycophantic Surge: al menos uno de los objetivos de la carga debe estar en Engagement Range de una unidad EMPEROR'S CHILDREN; la carga no se declara.`, p); return false; } } }   // Sycophantic Surge
  await this.offerStratagemWindow('charge.targetsSelected', 1 - p, { attacker: u, targets, active: p });
  await this.offerStratagemWindow('charge.ownDeclared', p, { unit: u, targets, active: p });   // «just after a friendly unit declares a charge» max = calcMax(roll);
  if (u.flags.reselectTargets) {   // Combat Embarkation: «your opponent can select new targets for that charge»
    delete u.flags.reselectTargets;
    const poss2 = this.enemies(p).filter(e => U.alive(e).length && e.location === 'battlefield' && canTarget(e) && (!o._only || o._only.has(e)) && (!u.flags.chargeOnly || u.flags.chargeOnly.has(e)) && !this.targetBanned(u, e, 'charge'));
    if (!poss2.length) { await this.notify('Carga fallida: sin objetivos posibles tras el embarque.', p); return false; }
    const ts2 = await this.ask('selectChargeTargets', p, { unit: u, options: poss2, max, reselect: true }, () => [poss2[0]]);
    targets.length = 0; (ts2 || []).filter(t => poss2.includes(t)).forEach(t => targets.push(t)); if (!targets.length) return false;
  }   // Photon Grenades: «just after an enemy unit has selected its charge target»
  if (!rerolled && targets.some(t => t.flags && t.flags.chargeRR && t.flags.chargeRR.owner === p && t.flags.chargeRR.turn === this.turn && U.unitKeywords(u).has(t.flags.chargeRR.kw))) {   // Suppress And Overwhelm
    const yes = await this.ask('rerollCharge', p, { unit: u, rolls: roll }, () => roll[0] + roll[1] < 7); if (yes) { roll = [this.dice.d6(), this.dice.d6()]; max = calcMax(roll); rerolled = true; await this.notify(`${u.name} repite la tirada de carga (Suppress And Overwhelm): ${roll.join('+')} = ${max}".`, p); } }
  { const hs = u.flags.baHiveSight; if (hs && hs.tag === this.turn + ':' + this.phase && targets.includes(hs.enemy)) { max = calcMax(roll); await this.notify(`Hive Sight: ${hs.enemy.name} es objetivo de la carga: +1 a la tirada de carga (${max}").`, p); } }   // Hive Sight (BA)
  // Divine Imperative (GSC Final Day, texto oficial): «each time your unit declares a charge, if that enemy unit is one of the targets of that charge, add 1 to Charge rolls made for your unit and you can re-roll the Charge roll». Primero se tira y se eligen objetivos (orden del motor); si la unidad elegida es objetivo, +1 y repetición opcional (una tirada no se repite más de una vez).
  { const di = u.flags.divImp; if (di && di.tag === this.turn + ':' + this.phase && targets.includes(di.enemy)) {
      u.flags.chargeMod = (u.flags.chargeMod || 0) + 1; max = calcMax(roll); await this.notify(`Divine Imperative: ${di.enemy.name} es objetivo de la carga: +1 a la tirada de carga (${max}").`, p);
      if (!rerolled && await this.ask('rerollCharge', p, { unit: u, rolls: roll }, () => max < 7)) { roll = [this.dice.d6(), this.dice.d6()]; max = calcMax(roll); rerolled = true; await this.notify(`Divine Imperative: ${u.name} repite la tirada de carga: ${roll.join('+')} = ${max}".`, p); }
      u.flags.chargeMod -= 1; } }
  { const rs = targets.map(t => t.flags && t.flags.repellingSphere && t.flags.repellingSphere.turn === this.turn ? t.flags.repellingSphere.fn(t) : 0).reduce((x, y) => Math.max(x, y), 0);   // Repelling Sphere
    if (rs) { u.flags.chargeMod = (u.flags.chargeMod || 0) - rs; max = calcMax(roll); await this.notify(`Repelling Sphere: −${rs} a la tirada de carga de ${u.name} (${max}").`, p); u.flags.chargeMod += rs; } }
  { const ca = targets.map(t => (t.flags && t.flags.chargeAura) || 0).reduce((x, y) => Math.max(x, y), 0);   // Imperialis of the Eternal Crusade: -2, no acumulativo con otros modificadores negativos
    if (ca) { const extra = Math.max(0, ca + Math.min(0, u.flags.chargeMod || 0)); if (extra) { u.flags.chargeMod = (u.flags.chargeMod || 0) - extra; max = calcMax(roll); await this.notify(`Imperialis of the Eternal Crusade: −${extra} a la tirada de carga de ${u.name} (${max}").`, p); u.flags.chargeMod += extra; } } }
  if (!rerolled && u.flags.rrChargeTgtFn && u.flags.rrChargeTgtFn(this, u, targets) && await this.ask('rerollCharge', p, { unit: u, rolls: roll }, () => max < 7)) {   // repetición que depende de los objetivos elegidos (Scroll of Proclamation)
    roll = [this.dice.d6(), this.dice.d6()]; max = calcMax(roll); rerolled = true; await this.notify(`${u.name} repite la tirada de carga: ${roll.join('+')} = ${max}".`, p); }
  { const tm = u.flags.chargeTgtMod; const n = tm ? tm(this, u, targets) : 0;   // modificador a la tirada de carga que depende de los objetivos elegidos (Lion's Blade: In The Lion's Claws)
    if (n) { u.flags.chargeMod = (u.flags.chargeMod || 0) + n; max = calcMax(roll); await this.notify(`${u.name}: ${n > 0 ? '+' : ''}${n} a la tirada de carga por los objetivos elegidos (${max}").`, p); u.flags.chargeMod -= n; } }
  await this.trigger('chargeTargetsSelected', u, targets, p);   // tras seleccionar objetivos y antes del Charge move (Emergency Combat Embarkation)
  if (this._chargeReselect) {   // Combat Embarkation: «esa unidad enemiga puede entonces seleccionar nuevos objetivos de carga para ese movimiento de carga»
    this._chargeReselect = false;
    const poss2 = poss.filter(e => e.location === 'battlefield' && U.alive(e).length && !this.targetBanned(u, e, 'charge'));
    if (poss2.length) { const ts2 = await this.ask('selectChargeTargets', p, { unit: u, options: poss2, max }, () => [poss2[0]]); const t2 = (ts2 || []).filter(t => poss2.includes(t)); targets.length = 0; targets.push(...t2); if (!targets.length) return false; await this.trigger('chargeTargetsSelected', u, targets, p); }
  }
  for (let i = targets.length - 1; i >= 0; i--) if (targets[i].location !== 'battlefield' || !U.alive(targets[i]).length) targets.splice(i, 1);
  if (!targets.length) { await this.notify('Carga fallida: todos los objetivos han embarcado.', p); return false; }
  this.noteTargeted(u, targets);
  if (u.flags.chargeBelowHalfBonus && targets.some(t => U.strengthState(t).belowHalf)) { max += u.flags.chargeBelowHalfBonus; await this.notify(`${u.name}: +${u.flags.chargeBelowHalfBonus} a la tirada de carga (algún objetivo está por debajo de la mitad de efectivos): ${max}".`, p); }
  if (u.flags.chargeObjBonus) { const T = require('./terrain'); if (targets.some(t => (this.scenario.objectives || []).some(ob => U.alive(t).some(m => T.inRange(m, ob, this.scenario))))) { max += u.flags.chargeObjBonus; await this.notify(`${u.name}: +${u.flags.chargeObjBonus} a la tirada de carga (objetivo a su alcance).`, p); } }
  if (u.flags.chargeFriendEngBonus && targets.some(t => this.engagedWith(t).some(f => f.owner === u.owner && f !== u))) { max += u.flags.chargeFriendEngBonus; await this.notify(`${u.name}: +${u.flags.chargeFriendEngBonus} a la tirada de carga (un objetivo está enganchado con unidades amigas): ${max}".`, p); }   // Spreading Madness
  { const pen = targets.reduce((a, t) => Math.max(a, (t.flags && t.flags.chargePenalty) || 0), 0); if (pen) { max = Math.max(0, max - pen); await this.notify(`${targets.find(t => t.flags && t.flags.chargePenalty === pen).name}: −${pen} a la tirada de carga de ${u.name} (se aplica una sola vez aunque haya varias unidades con la habilidad).`, p); } }   // Runes Of Fortune
  const all = this.units.filter(x => x.location === 'battlefield' && U.alive(x).length);
  const spec = { moveType: 'charge', maxFor: () => max, fly: m => skies,
    passMVEnemies: true,
    while: saved => { for (const m of U.alive(u)) { const s = saved.get(m.id); const before = nearestTarget({ ...s, r: m.r, len: m.len, h: m.h }, targets), after = nearestTarget(m, targets); if (!(after < before - 1e-9) && !(after <= 1e-9 && before <= 1e-9 && false)) return 'Cada modelo debe terminar más cerca de uno o más objetivos de carga'; } return null; },
    after: () => {
      const eng = U.enemiesEngagedWith(u, all);
      if (u.flags.chargeMustClosest && targets.length) { const cl = targets.slice().sort((x, y) => this.unitDist(u, x) - this.unitDist(u, y))[0]; if (!eng.includes(cl)) return 'La unidad debe terminar la carga enganchada con el objetivo de carga más cercano'; }   // Bloody Fury
      if (tfOn && !eng.some(e => this.engagedWith(e).some(f2 => f2 !== u && f2.owner === p && U.unitHas(f2, 'CHARACTER')))) return 'Tireless Fervour: debe terminar la carga enganchada con una unidad enemiga enganchada con una unidad CHARACTER amiga';
      if (!targets.every(t => eng.includes(t))) return 'La unidad debe quedar enganchada con todos los objetivos de carga';
      if (eng.some(e => !targets.includes(e))) return 'La unidad no puede quedar enganchada con unidades que no son objetivo de carga';
      if (u.flags.chargeEngageOne && !u.flags.chargeEngageOne.some(e => eng.includes(e))) return 'Debe terminar la carga enganchada con una de las unidades enemigas indicadas';
      return null; } };
  await this.trigger('chargeMoveStarted', u, p);   // antes de mover (posición inicial de la carga)
  const _bst = new Map(U.alive(u).map(m => [m, { x: m.x, y: m.y }]));
  const ok = await this.runChargeMove(u, p, spec, max, targets);
  if (this.baBreakFinish) await this.baBreakFinish(u, p, ok, _bst);
  if (!ok) { await this.notify(`${u.name}: la carga falla.`, p); return false; }
  const f = this.tf(u); f.charged = true; f.movedKind = 'charge';
  await this.trigger('chargeMoveEnded', u, p);
  if (o.noBonus) f.noChargeBonus = true; else f.fightsFirstTurn = this.turn;          // 11.04: Fights First hasta fin de turno (salvo "sin bono de carga")
  await this.offerStratagemWindow('charge.afterMove', p, { unit: u });                // Crushing Impact
  await this.offerStratagemWindow('charge.afterEnemyCharge', 1 - p, { active: p, mover: u });   // "justo después de que una unidad enemiga termine un movimiento de carga"
  await this.flushDestroyed();
  return true;
};
P.runChargeMove = async function (u, p, spec, max, targets) {
  for (let i = 0; i < 5; i++) {
    const plan = await this.ask('moveUnit', p, { unit: u, type: 'charge', max: U.alive(u).map(m => ({ id: m.id, max })), targets }, () => null); if (!plan) return false;
    const r = M.tryMove(this, u, plan, spec); if (r.ok) return true; await this.notify('Carga no válida: ' + r.errors.join('; '), p);
  }
  return false;
};
// 15.11 Heroic Intervention
P.heroicIntervention = async function (u, p, ch = {}) {
  const mode = await this.ask('heroicMode', p, { unit: u, modes: ['leap', 'fray'] }, () => 'leap');
  if (mode === 'fray') { if (this.players[p].cp < 1) return false; this.players[p].cp -= 1; }                // +1PC
  return this.resolveCharge(u, p, mode === 'fray' ? { cap6: true, targetRange: 6, heroic: true } : { leap: true, heroic: true });
};
// ===== 12 Fase de lucha =====
P.phase_fight = async function (p) {
  await this.trigger('startOfFight', p);                                             // 12.01
  // 12.02 Pile in: primero el jugador activo, luego el oponente
  for (const pl of [p, 1 - p]) for (const u of this.bf(pl).filter(u => this.pileInEligible(u))) { if (this.pf(u).pile) continue; this.pf(u).pile = true; const go = await this.ask('pileIn?', pl, { unit: u }, () => false); if (go) await this.pileIn(u, pl); }
  await this.fightStep(p);                                                           // 12.04
  // 12.07 Consolidar
  for (const pl of [p, 1 - p]) for (const u of this.bf(pl).filter(u => this.tf(u).eligibleToFightThisPhase)) { const go = await this.ask('consolidate?', pl, { unit: u }, () => false); if (go) await this.consolidate(u, pl); }
  await this.trigger('endOfFight', p);                                               // 12.09
};
P.pileInEligible = function (u, overrun) { return this.engaged(u) || this.tf(u).charged || !!overrun; };
P.pileIn = async function (u, p, overrun) {
  const eng = this.engagedWith(u); let targets;
  if (eng.length) targets = eng; else { const near = this.enemies(p).filter(e => this.unitDist(u, e) <= 5); const sel = await this.ask('selectPileInTargets', p, { unit: u, options: near }, () => near.slice(0, 1)); targets = (sel || []).filter(t => near.includes(t)); }
  if (!targets.length) return false;
  const startEng = new Map(U.alive(u).map(m => [m.id, new Set(targets.filter(t => U.alive(t).some(o => G.within(m, o, 2, 5))).map(t => t.id))]));
  const allEnemy = this.enemies(p);
  const startPosP = new Map(U.alive(u).map(m => [m.id, { x: m.x, y: m.y }]));
  const lc = mv => { const l = u.flags.looseCloser; return l && l.moves.includes(mv) ? l : null; };
  const d3c = new Map(); const dacM = this.units.some(x => x.owner !== u.owner && x.flags.dacFav && this.engagedWith(u).includes(x)) ? 2 : 0; const foSix = !!u.flags.pileFO && (U.strengthState(u).belowStart || this.units.some(x => x.owner === u.owner && x.location === 'battlefield' && U.alive(x).length && (U.unitKeywords(x).has('CHAPLAIN') || U.alive(x).some(xm => (xm.keywords || []).includes('CHAPLAIN'))) && (x === u || this.unitDist(u, x) <= 12 + 1e-9)));   // Furious Onslaught: a 12" de un CHAPLAIN amigo o por debajo de Starting Strength → hasta 6"
  const pileMax = m => { if (u.flags.pileFO) { if (foSix) return 6; if (!d3c.has(m.id)) d3c.set(m.id, this.dice.expr('D3') + 3); return d3c.get(m.id); } if (u.flags.pileD3 == null) return Math.max(0, (u.flags.pileDist || 3) - dacM); if (!d3c.has(m.id)) d3c.set(m.id, this.dice.expr('D3') + u.flags.pileD3); return d3c.get(m.id); };
  const spec = { maxFor: m => baseContact(m, allEnemy) ? 0 : pileMax(m), passMVEnemies: true,
    while: saved => { for (const m of U.alive(u)) { const s = saved.get(m.id); if (s.x === m.x && s.y === m.y) continue; const cl = targets.reduce((b, t) => { const d = nearestTarget(m, [t]); return !b || d < b.d ? { t, d } : b; }, null).t; const before = nearestTarget({ ...s, r: m.r, len: m.len, h: m.h }, [cl]), after = nearestTarget(m, [cl]); if (!(after < before - 1e-9) && !(lc('pilein') && (!lc('pilein').strict || after <= before + 1e-9))) return 'Cada modelo movido debe terminar más cerca del objetivo de pile-in más cercano'; } return null; },
    after: () => { if (!this.engaged(u)) return 'La unidad debe quedar enganchada';
      if (u.flags.pileFO && U.alive(u).some(m => { const s0 = startPosP.get(m.id); return s0 && Math.hypot(m.x - s0.x, m.y - s0.y) > 3 + 1e-9; }) && !this.engaged(u)) return 'Furious Onslaught: para mover más de 3" debe terminar enganchada con alguna unidad enemiga'; for (const m of U.alive(u)) for (const id of startEng.get(m.id)) { const t = targets.find(x => x.id === id); if (t && !U.alive(t).some(o => G.within(m, o, 2, 5))) return 'Cada modelo que empezó enganchado debe seguir enganchado con esa unidad'; } return null; } };
  if (this.baPileSpec) this.baPileSpec(u, spec);
  if (this.boardingGuard) this.boardingGuard(u, spec, 'pilein');
  return this.runMove(u, p, 'pilein', spec, { targets });
};
// 12.04 Secuencia de lucha
P.fightFirst = function (u) {
  const f = this.tf(u), ff = f.fightsFirstTurn === this.turn || U.alive(u).every(m => U.modelKw(m).includes('FIGHTS FIRST') || m.mods.fightsFirst) || u.flags.fightsFirstUntil === this.turn + ':fight';
  return !!ff;
};
P.eligibleToFight = function (u) { const f = this.pf(u); return !f.fought && u.location === 'battlefield' && U.alive(u).length && (this.engaged(u) || f.engagedAtStart || this.tf(u).charged); };
P.fightStep = async function (p) {
  for (const u of this.bf()) { this.pf(u).engagedAtStart = this.engaged(u); this.pf(u).unengagedAtStart = !this.engaged(u); }
  let turnP = p, stage = 'ff', passes = 0;
  const elig = pl => this.bf(pl).filter(u => this.eligibleToFight(u));
  const resolveOne = async (pl, units) => {
    let u = this.mustFightNext && units.includes(this.mustFightNext) && pl === this.mustFightNext.owner ? this.mustFightNext : null; this.mustFightNext = null;
    if (!u) u = await this.ask('selectUnitToFight', pl, { units, stage }, () => units[0]); if (!units.includes(u)) u = units[0];
    await this.fightUnit(u, pl);
    await this.offerStratagemWindow('fight.afterEnemyResolved', 1 - pl, { eligible: elig(1 - pl), attacker: u, active: pl }); // Counteroffensive
  };
  for (let guard = 0; guard < 500; guard++) {
    if (stage === 'ff') {
      const ffs = elig(turnP).filter(u => this.fightFirst(u));
      if (ffs.length) { await resolveOne(turnP, ffs); turnP = 1 - turnP; passes = 0; continue; }
      const other = elig(1 - turnP).filter(u => this.fightFirst(u));
      if (other.length) { turnP = 1 - turnP; continue; }
      stage = 'rest'; continue;                                                       // sin Fights First: pasar a los combates restantes
    }
    // Resolve Remaining Combats
    const all = elig(turnP);
    const ffNow = this.bf().filter(u => this.eligibleToFight(u) && this.fightFirst(u));
    if (ffNow.length) { stage = 'ff'; continue; }                                    // "return to the Fights First step"
    if (!all.length) { if (!elig(1 - turnP).length) break; turnP = 1 - turnP; continue; }
    // Apéndice: elegible pero sin poder luchar: pasar si todas a más de 5" de enemigos
    if (all.every(u => this.enemies(turnP).every(e => this.unitDist(u, e) > 5))) { const pass = await this.ask('passFight', turnP, { units: all }, () => true); if (pass) { passes++; if (passes >= 2 || !elig(1 - turnP).length) break; turnP = 1 - turnP; continue; } }
    await resolveOne(turnP, all); turnP = 1 - turnP; passes = 0;
  }
};
P.fightUnit = async function (u, p) {
  const f = this.pf(u); const eng = this.engaged(u);
  const types = []; if (eng) types.push('normal');
  if (!eng || f.unengagedAtStart) { if (!eng && (f.engagedAtStart || this.tf(u).charged)) types.push('overrun'); else if (eng && f.unengagedAtStart) types.push('overrun'); }
  if (!eng && !types.includes('overrun') && (f.engagedAtStart || this.tf(u).charged)) types.push('overrun');
  const t = types.length ? await this.ask('selectFightType', p, { unit: u, types }, () => types[0]) : null; const type = types.includes(t) ? t : types[0];
  f.fought = true; this.tf(u).eligibleToFightThisPhase = true; for (const m of U.alive(u)) m.fought = this.phaseKey();
  await this.trigger('unitSelectedToFight', u, p);
  await this.offerStratagemWindow('fight.afterSelect', p, { unit: u });
  await this.offerStratagemWindow('fight.enemySelect', 1 - p, { attacker: u, active: p });   // Emp Grenades             // Epic Challenge
  if (type === 'overrun') { f.pile = false; await this.pileIn(u, p, true); }       // 12.06: movimiento pile-in adicional
  await this.fight(u, p);
};
// 04 (lucha): armas cuerpo a cuerpo, objetivos enganchados, reparto de ataques
P.fight = async function (u, p, opts = {}) {
  const entries = []; let singleTarget = true; const used = new Set(); const startCount = new Map(); const sel = [];
  for (const m of (opts.only || [...U.alive(u), ...u.models.filter(x => x.lingering)])) {
    const mw = (m.weapons || []).filter(isMelee); if (!mw.length) continue;
    const extra = mw.filter(w => W.has(w, 'EXTRA ATTACKS').length), norm = mw.filter(w => !W.has(w, 'EXTRA ATTACKS').length);
    let chosen = await this.oneProfilePerWeapon(p, m, extra.slice());                  // un solo perfil por arma
    if (norm.length) { const w = await this.ask('selectMeleeWeapon', p, { model: m, options: norm }, () => norm[0]); chosen.push(norm.includes(w) ? w : norm[0]); } // 24.11
    for (const w of chosen) sel.push({ model: m, weapon: w });
  }
  const meleeTargeted = new Set();   // unidades enemigas que esta unidad ya ha elegido como objetivo en esta activación
  for (const s of sel) {
    const engagedEnemies = this.enemies(p).filter(e => !(this.pf(u).formlessBan && this.pf(u).formlessBan.has(e)) && U.alive(e).some(o => G.within(s.model, o, (u.flags.crushAll === this.turn + ':' + this.phase || u.flags.crushAll === true) && U.alive(u).some(um => U.alive(e).some(eo => G.within(um, eo, 2, 5))) ? 3 : 2, 5)) && (!U.unitHas(e, 'AIRCRAFT') || U.modelKw(s.model).includes('FLY')) && (!U.unitHas(u, 'AIRCRAFT') || U.unitHas(e, 'FLY') || U.alive(e).some(x => U.modelKw(x).includes('FLY'))));
    { const tn = engagedEnemies.filter(e => e.flags && e.flags.taunt);                       // efecto: debe elegir a la unidad provocadora / solo si no hay otros objetivos elegibles
      const must = tn.filter(e => e.flags.taunt.mode === 'must'); if (must.length) engagedEnemies.splice(0, engagedEnemies.length, ...must);
      for (const e of tn.filter(e => e.flags.taunt.mode === 'unlessKw')) if (engagedEnemies.some(o => o !== e && U.unitKeywords(o).has(e.flags.taunt.kw))) engagedEnemies.splice(engagedEnemies.indexOf(e), 1); }
    { const oe = u.flags.onlyEnemy; if (oe && oe.key === this.round + ':' + this.turn + ':' + this.phase && engagedEnemies.includes(oe.unit)) engagedEnemies.splice(0, engagedEnemies.length, oe.unit); }   // Hungry For Combat
    if (u.flags.fightOnly) { const keep = engagedEnemies.filter(e => e === u.flags.fightOnly); engagedEnemies.length = 0; engagedEnemies.push(...keep); }   // Engine Of Wrath: «can only target that enemy unit»
    if (!engagedEnemies.length && u.flags.fightReach) { const ue = this.engagedWith(u); engagedEnemies.push(...this.enemies(p).filter(e => ue.includes(e) && U.alive(e).some(o => G.within(s.model, o, u.flags.fightReach, 5)))); }   // Bloodthirsty Horde / Deranged Ferocity
    if (this.baMustOpp && this.baMustOpp.has(s.model)) { const Bo = require('./boarding'), hh = (this.scenario && this.scenario.hatchways) || []; const keep = engagedEnemies.filter(e => hh.some(h => U.alive(e).every(o => Bo.opposite(s.model, o, h)))); engagedEnemies.length = 0; engagedEnemies.push(...keep); }   // Imperious Advance / Ceramite Bulwark / Moulded Musculature: solo unidades totalmente al otro lado de un Hatchway
    if (!engagedEnemies.length) continue;
    const A0 = typeof s.weapon.A === 'number' ? s.weapon.A : null;
    const picks = await this.ask('selectMeleeTargets', p, { model: s.model, weapon: s.weapon, options: engagedEnemies }, () => [{ unit: engagedEnemies[0] }]);
    let tg = (picks || []).filter(x => engagedEnemies.includes(x.unit));
    if (A0 !== null && tg.length > A0) tg = tg.slice(0, A0);                           // no más objetivos que su A
    if (!tg.length) continue;
    for (const x of tg) if (!meleeTargeted.has(x.unit)) { meleeTargeted.add(x.unit); await this.trigger('meleeTargeted', u, x.unit, p); }   // «when an enemy unit targets this unit» (antes de resolver esos ataques)
    // 04.03 dividir ataques: al menos 1 por unidad; si hay uno solo, n = null (se tira normal)
    if (tg.length > 1) { const total = this.dice.expr(s.weapon.A); let left = total; tg = tg.map((t, i) => { const n = i === tg.length - 1 ? left : Math.max(1, Math.min(left - (tg.length - 1 - i), t.n || 1)); left -= n; return { unit: t.unit, n }; }); }
    entries.push({ model: s.model, weapon: s.weapon, targets: tg }); tg.forEach(t => { used.add(t.unit); startCount.set(t.unit, U.alive(t.unit).length); });
  }
  entries.forEach(e => { e.startCount = startCount; e.singleTarget = used.size === 1 && e.targets.length === 1; });
  { const key = this.round + ':' + this.turn + ':' + this.phase;   // Shield Of Honour: -1 a impactar y a herir a los ataques de un modelo enganchado con la unidad protegida que no apunten TODOS a ella
    for (const P of this.enemies(p).filter(x => x.flags && x.flags.shieldAll === key && U.alive(x).length)) {
      const byModel = new Map(); for (const e of entries) (byModel.get(e.model) || byModel.set(e.model, []).get(e.model)).push(e);
      for (const [m, es] of byModel) { if (!U.alive(P).some(o => G.within(m, o, 1, 5))) continue;
        if (es.every(e => e.targets.every(t => t.unit === P))) continue;
        es.forEach(e => { e.shieldPen = true; }); await this.notify(`Shield Of Honour: los ataques de ${m.name || 'un modelo'} de ${u.name} no apuntan todos a ${P.name} → −1 a impactar y −1 a herir.`, P.owner); } } }
  const hazardous = entries.filter(e => W.has(e.weapon, 'HAZARDOUS').length || u.flags.hazardMelee || (e.targets || []).some(t => t.unit && t.unit.flags && t.unit.flags.spiteHaz && U.alive(t.unit).length) || (W.has(e.weapon, 'PSYCHIC').length && (e.targets || []).some(t => t.unit && t.unit.flags && t.unit.flags.psyDominion === this.turn + ':' + this.phase))).length;
  await this.resolveEntries(u, entries, { kind: 'fight' });
  if (hazardous) { const h = await A.hazardRollsA(this.ctx(), u, hazardous); await this.notify(`${u.name}: [HAZARDOUS] ${h.rolls.join(',')} → ${h.mortal} mortal(es).`, p); }
  if (!opts.only) await this.fightOnDeath(u, p);
  if (!opts.only) for (const m of u.models) if (m.lingering) { m.lingering = false; m.onBattlefield = false; } if (!opts.only && this.resolveDeferredDD) await this.resolveDeferredDD();   // 'when your unit has fought … that model is removed'
  await this.flushDestroyed();
  if (!opts.only) await this.trigger('afterFight', u);
  if (!opts.only) await this.offerStratagemWindow('fight.ownAfterFought', p, { unit: u, active: this.active });   // «just after a friendly unit has fought»
};
// 12.08 Consolidación
P.consolidate = async function (u, p) {
  if (this.offerStratagemWindow) await this.offerStratagemWindow('fight.consolidateSelected', p, { unit: u, active: p });   // Establish Supremacy: «when a friendly entrenched unit is selected to make a consolidation move»
  if (u.flags.consolNormal6 && this.synapseRange && this.synapseRange(u) && !this.engagedWith(u).length && await this.ask('useUnitAbility', p, { unit: u, ability: 'Overrun', text: `${u.name}: en lugar de Consolidar, puede hacer un movimiento Normal de hasta 6".` }, () => true)) {   // Overrun
    const f = this.tf(u), keep = { moved: f.moved, advanced: f.advanced, fellBack: f.fellBack };
    const ok = await this.runMove(u, p, 'normal', { maxFor: () => 6, passMVEnemies: true, after: () => (this.engagedNoAir && this.engagedNoAir(u).length) ? 'Tras mover, la unidad debe estar sin enganchar' : null }, { mode: 'normal', skies: false });
    Object.assign(this.tf(u), keep); return ok; }
  const serp = !!(u.flags.baSerpent && this.scenario.boarding), serpD = serp ? 3 + this.dice.d3() : null;   // Serpent Strike: D3+3" en lugar de 3"
  if (serp) await this.notify(`Serpent Strike: ${u.name} puede consolidar hasta ${serpD}".`, p);
  const eng = this.engagedWith(u); let mode, targets, obj;
  const near = this.enemies(p).filter(e => this.unitDist(u, e) <= (serp ? serpD : 3));
  const objs = (this.scenario.objectives || []).filter(o => U.alive(u).some(m => T.inRange(m, o, this.scenario) || Math.hypot(m.x - (o.x ?? m.x), m.y - (o.y ?? m.y)) <= 3 + m.r));
  let dpObj = false;   // BA Dark Purpose: la unidad HERETIC ASTARTES no enganchada puede consolidar hacia el objetivo más cercano
  if (this.scenario.boarding && u.flags.baDarkPurpose && !eng.length && (this.scenario.objectives || []).length) {
    const cl = this.scenario.objectives.map(o => ({ o, d: Math.min(...U.alive(u).map(m => Math.hypot(m.x - (o.x ?? m.x), m.y - (o.y ?? m.y))))})).sort((x, y) => x.d - y.d)[0].o;
    let use = true; if (near.length) { const c = await this.ask('chooseAbilityOption', p, { unit: u, ability: 'Dark Purpose', options: ['objective', 'engaging'] }, () => 'objective'); use = c === 'objective' || c === 0; }
    if (use) { dpObj = true; mode = 'objective'; obj = cl; await this.notify(`Dark Purpose: ${u.name} consolida hacia el objetivo marcador más cercano.`, p); } }
  let forceObj = false; if (!dpObj && u.flags.consolObjAny && objs.length && (eng.length || near.length)) { const opts = ['objective', eng.length ? 'ongoing' : 'engaging']; const c = await this.ask('chooseAbilityOption', p, { unit: u, ability: typeof u.flags.consolObjAny === 'string' ? u.flags.consolObjAny : 'Emperor’s Domain', options: opts }, () => opts[0]); forceObj = c === 'objective' || c === 0; }
  let mmH = null;   // Monstrous Momentum (BA): si no está enganchada, puede terminar lo más cerca posible del Hatchway más cercano (en lugar del enemigo visible más cercano) y luego intentar operarlo
  { const mm = u.flags.baMonstMom; if (!dpObj && mm && mm.tag === this.turn + ':' + this.phase && this.scenario.boarding && !eng.length && this.hatchways) {
      const cl = this.hatchways().filter(h => !h.open).map(h => ({ h, d: Math.min(...U.alive(u).map(m => this.baHatchDist(m, h))) })).sort((x, y) => x.d - y.d)[0];
      if (cl) { let use = true; if (near.length) { const c = await this.ask('chooseAbilityOption', p, { unit: u, ability: 'Monstrous Momentum', options: ['hatchway', 'engaging'] }, () => 'hatchway'); use = c === 'hatchway' || c === 0; }
        if (use) { mmH = cl.h; mode = 'hatch'; await this.notify(`Monstrous Momentum: ${u.name} consolida lo más cerca posible del Hatchway más cercano.`, p); } } } }
  if (mmH) { /* ya fijado */ }
  else if (dpObj) { /* ya fijado */ }
  else if (forceObj) { mode = 'objective'; obj = await this.ask('selectObjective', p, { unit: u, options: objs }, () => objs[0]); if (!objs.includes(obj)) obj = objs[0]; }
  else if (eng.length) { mode = 'ongoing'; targets = eng; }
  else if (near.length) { mode = 'engaging'; const s = await this.ask('selectConsolidateTargets', p, { unit: u, options: near }, () => near.slice(0, 1)); targets = (s || []).filter(x => near.includes(x)); if (!targets.length) return false; }
  else if (objs.length) { mode = 'objective'; obj = await this.ask('selectObjective', p, { unit: u, options: objs }, () => objs[0]); if (!objs.includes(obj)) obj = objs[0]; }
  else if (serp) mode = 'free';   // Serpent Strike: si no puede terminar enganchada con enemigos visibles, aun así consolida en cualquier dirección
  else return false;
  if (mode === 'objective' && serp && this.scenario.boarding && !dpObj) mode = 'free';
  if (mode === 'objective' && this.scenario.boarding && !dpObj) { await this.notify(`${u.name}: Boarding Actions — si la unidad no puede terminar el movimiento en Engagement Range de una unidad enemiga y en Unit Coherency, no puede consolidar hacia el objetivo más cercano.`, p); return false; }
  const allEnemy = this.enemies(p);
  const startEng = new Map(U.alive(u).map(m => [m.id, new Set((targets || []).filter(t => U.alive(t).some(o => G.within(m, o, 2, 5))).map(t => t.id))]));
  const lc = mv => { const l = u.flags.looseCloser; return l && l.moves.includes(mv) ? l : null; };
  const startPos = new Map(U.alive(u).map(m => [m.id, { x: m.x, y: m.y }]));
  const spec = { maxFor: m => (mode === 'ongoing' && baseContact(m, allEnemy)) ? 0 : Math.max(0, (serp ? serpD : (u.flags.consolDist || u.flags.pileDist || 3)) - (this.units.some(x => x.owner !== u.owner && x.flags.dacFav && this.engagedWith(u).includes(x)) ? 2 : 0)), passMVEnemies: true,
    while: saved => { if (mode === 'hatch') { for (const m of U.alive(u)) { const s = saved.get(m.id); if (s.x === m.x && s.y === m.y) continue; const d1 = this.baHatchDist(m, mmH), d0 = this.baHatchDist({ ...m, x: s.x, y: s.y }, mmH); if (!(d1 < d0 - 1e-9)) return 'Monstrous Momentum: cada modelo que se mueva debe acabar más cerca del Hatchway'; } return null; } if (mode === 'free') return null; for (const m of U.alive(u)) { const s = saved.get(m.id); if (s.x === m.x && s.y === m.y) continue; if (mode === 'objective') { const inR = T.inRange(m, obj, this.scenario); if (!inR) { const d0 = Math.hypot(s.x - obj.x, s.y - obj.y), d1 = Math.hypot(m.x - obj.x, m.y - obj.y); if (!(d1 < d0)) return 'Cada modelo debe terminar dentro del alcance del objetivo o más cerca de él'; } continue; } const cl = targets.reduce((b, t) => { const d = nearestTarget(m, [t]); return !b || d < b.d ? { t, d } : b; }, null).t; const before = nearestTarget({ ...s, r: m.r, len: m.len, h: m.h }, [cl]), after = nearestTarget(m, [cl]); if (!(after < before - 1e-9) && !(lc('consolidate') && (!lc('consolidate').strict || after <= before + 1e-9))) return 'Cada modelo movido debe terminar más cerca de la unidad enemiga seleccionada más cercana'; } return null; },
    after: () => {
      if (u.flags.consolReqAcq && U.alive(u).some(m => { const s0 = startPos.get(m.id); return s0 && Math.hypot(m.x - s0.x, m.y - s0.y) > 3 + 1e-9; })) { const aq = this.players[p].acquisition, acs = aq ? (aq.all ? aq.all() : [aq.obj].filter(Boolean)) : []; if (!(acs.some(ac => U.alive(u).some(m => T.inRange(m, ac, this.scenario))))) return 'Priority Reclamation: para mover hasta 6" la unidad debe terminar la Consolidación dentro del alcance de tu Acquisition objective marker'; }
      if (mode === 'ongoing') { for (const m of U.alive(u)) for (const id of startEng.get(m.id)) { const t = targets.find(x => x.id === id); if (t && !U.alive(t).some(o => G.within(m, o, 2, 5))) return 'Cada modelo que empezó enganchado debe seguir enganchado'; } }
      if (mode === 'engaging') { const e = this.engagedWith(u); if (!targets.every(t => e.includes(t))) return 'La unidad debe quedar enganchada con todas las unidades seleccionadas'; }
      if (mode === 'objective' && !U.alive(u).some(m => T.inRange(m, obj, this.scenario))) return 'La unidad debe quedar al alcance del objetivo';
      if (u.flags.consolEngage && U.alive(u).some(m => { const s0 = startPos.get(m.id); return s0 && Math.hypot(m.x - s0.x, m.y - s0.y) > 3 + 1e-9; }) && !this.engagedWith(u).length) return 'Para mover más de 3" la unidad debe terminar enganchada con alguna unidad enemiga';
      return null; } };
  if (this.baPileSpec) this.baPileSpec(u, spec);
  if (this.boardingGuard) this.boardingGuard(u, spec, 'consolidate');
  const ok = await this.runMove(u, p, 'consolidate', spec, { mode, targets, obj });
  if (ok && mmH && !mmH.open && U.alive(u).length && !this.engagedWith(u).length && U.alive(u).some(m => this.baHatchDist(m, mmH) <= 1 + 1e-9)) { const go = await this.ask('useOncePerBattle', p, { unit: u, ability: 'Monstrous Momentum', text: 'Intentar operar el Hatchway tras consolidar.' }, () => true); if (go) await this.operateHatchway(u, p, mmH); }   // «Your unit can then attempt to operate that Hatchway»
  if (ok && (mode === 'engaging' || mode === 'ongoing')) for (const e of this.engagedWith(u).filter(e => !this.pf(e).fought)) { // el oponente debe seleccionarlas: pasan a ser elegibles y luchan
    this.pf(e).engagedAtStart = true; await this.fightUnit(e, e.owner); }
  return ok;
};
module.exports = {};

// Efecto "destroyed model can fight": tras terminar los ataques de la unidad atacante, los modelos destruidos
// (en unidades con el efecto) que aún no han luchado pueden luchar antes de ser retirados.
P.phaseKey = function () { return this.turn + ':' + this.phase; };
P.fightOnDeath = async function (attacker, p) {
  const cand = (this.destroyedNow || []).filter(x => x.m.unit && x.m.unit.flags && x.m.unit.flags.fightOnDeath !== undefined && (!x.m.unit.flags.fodOnly || x.m.unit.flags.fodOnly === x.m) && x.m.unit.owner !== p && x.m.fought !== this.phaseKey() && !x.m.fodDone && !(x.m.unit.flags.fodExclKw && (x.m.keywords || []).some(k => String(k).toUpperCase() === x.m.unit.flags.fodExclKw)) && (!x.m.unit.flags.fodModelKw || (x.m.keywords || []).some(k => String(k).toUpperCase() === x.m.unit.flags.fodModelKw)) && (!x.m.unit.flags.fodMelee || x.byAttack));
  for (const x of cand) {
    const m = x.m, need = m.unit.flags.fightOnDeath; m.fodDone = true;
    const fl = m.unit.flags;
    if (need > 0 || fl.fodRound) {
      let r = this.dice.d6(); const raw = r;
      for (const md of (fl.fodMods || [])) if ((md.fav && this.isFavoured && this.isFavoured(m.unit)) || (md.flow && this.flowOfMagic && this.flowOfMagic[m.unit.owner] && this.flowOfMagic[m.unit.owner].wholly(m.unit)) || (md.kw && (U.unitKeywords(m.unit).has(md.kw) || U.modelKw(m).includes(md.kw))) || (md.flag && fl[md.flag]) || (md.attackerFlag && attacker && attacker.flags && attacker.flags[md.attackerFlag]) || (md.fn && md.fn(this, m.unit))) r += md.n;
      const ok = fl.fodRound ? r > this.round : r >= need;
      await this.notify(`${m.unit.name}: tirada ${raw}${r !== raw ? ' (modificada: ' + r + ')' : ''} (${fl.fodRound ? 'debe superar la ronda ' + this.round : 'necesita ' + need + '+'}) para que el modelo destruido luche.`, m.unit.owner); if (!ok) continue; }
    m.destroyed = false; const wasW = m.wounds; m.wounds = Math.max(1, m.wounds);
    this.destroyedNow = this.destroyedNow.filter(y => y !== x);
    await this.notify(`${m.unit.name}: un modelo destruido lucha antes de ser retirado.`, m.unit.owner);
    await this.fight(m.unit, m.unit.owner, { only: [m] });
    m.fought = this.phaseKey(); m.destroyed = true; m.wounds = wasW; this.destroyedNow.push(x);
  }
};

{ const _fight = P.fight;
  P.fight = async function (u, p, opts = {}) { const prev = this.retalLog; this.retalLog = []; const r = await _fight.call(this, u, p, opts); const log = this.retalLog; this.retalLog = prev; if (log.length && this.processRetaliation) await this.processRetaliation(log); return r; }; }
{ const _o = P.resolveCharge; P.resolveCharge = async function (...a) { const prev = this._actor, u = a[0]; if (u && u.models) this._actor = u; try { return await _o.apply(this, a); } finally { this._actor = prev; } }; }   // unidad que actúa (origen de heridas mortales)
{ const _o = P.fightUnit; P.fightUnit = async function (...a) { const prev = this._actor, u = a[0]; if (u && u.models) this._actor = u; try { return await _o.apply(this, a); } finally { this._actor = prev; } }; }   // unidad que actúa (origen de heridas mortales)
