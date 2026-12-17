'use strict';
const U = require('./unit'), G = require('./geom'), A = require('./attack'), M = require('./moves'), T = require('./terrain');
const { Game } = require('./game'); const P = Game.prototype;
// ===== 03.02 Colocar (set up) =====
// plan.models: [{id,x,y,z,rot}] posiciones absolutas
P.validateSetUp = function (u, plan, o = {}) {
  const errs = [], B = this.scenario.board || M.BF, saved = new Map(U.alive(u).map(m => [m.id, { x: m.x, y: m.y, z: m.z, rot: m.rot, onBattlefield: m.onBattlefield }]));
  const pl = new Map((plan.models || []).map(x => [x.id, x]));
  for (const m of U.alive(u)) { const s = pl.get(m.id); if (!s) { errs.push(`Falta colocar el modelo ${m.id}`); continue; } Object.assign(m, { x: s.x, y: s.y, z: s.z ?? 0, rot: s.rot ?? 0, onBattlefield: true }); }
  const prevLoc = u.location; u.location = 'battlefield';
  const all = this.units.filter(x => x !== u && x.location === 'battlefield').flatMap(U.alive);
  for (const m of U.alive(u)) {
    if (m.x - m.r < 0 || m.y - m.r < 0 || m.x + m.r > B.w || m.y + m.r > B.h) errs.push('Fuera del campo');
    if (all.some(o => G.sdist(m, o) < -1e-6 && G.vdist(m, o) <= 0) || U.alive(u).some(o => o !== m && G.sdist(m, o) < -1e-6 && G.vdist(m, o) <= 0)) errs.push('Peanas solapadas');   // incluye solapes entre modelos de la propia unidad (hallazgo oráculo B)
    { const pe = T.perchError(m, this.units); if (pe) errs.push(pe); }
    if (o.wholly && !o.wholly(m)) errs.push('Un modelo no está totalmente dentro de la distancia de colocación');
    if (o.each) { const e = o.each(m); if (e) errs.push(e); }
  }
  if (!U.inCoherency(u)) errs.push('La unidad no está en coherencia');
  if (!o.allowEngaged && this.engagedWith(u).length) errs.push('La unidad debe quedar sin enganchar');
  if ((o.preferUnengaged || o.prefer) && !errs.length) {   // errata 18.05: un modelo solo puede quedar enganchado si no era posible colocarlo sin enganchar
    const foes = this.units.filter(x => x.owner !== u.owner && x.location === 'battlefield').flatMap(U.alive), others = all.concat(U.alive(u));
    const free = (m, x, y) => { const c = { x, y, z: m.z || 0, r: m.r, base: m.base, shape: m.shape, rot: m.rot, w: m.w, h: m.h }; try { if (x - m.r < 0 || y - m.r < 0 || x + m.r > B.w || y + m.r > B.h) return false; if (!o.wholly(Object.assign(Object.create(Object.getPrototypeOf(m)), m, c))) return false; const cm = Object.assign(Object.create(Object.getPrototypeOf(m)), m, c); if (others.some(q => q !== m && G.sdist(cm, q) < -1e-6)) return false; return !foes.some(f => G.within(cm, f, 2, 5)); } catch (e) { return false; } };
    if (o.preferUnengaged && o.allowEngaged) for (const m of U.alive(u)) if (foes.some(f => G.within(m, f, 2, 5))) {
      let can = false; for (let dx = -8; dx <= 8 && !can; dx += 0.5) for (let dy = -8; dy <= 8 && !can; dy += 0.5) if (free(m, m.x + dx, m.y + dy)) can = true;
      if (can) { errs.push('Errata 18.05: un modelo solo puede quedar enganchado si no puede colocarse sin enganchar'); break; }
    }
    // errata v1.7 de 18.05 (9-dic-2026): «dentro de 3" del TRANSPORT si es posible»; un modelo solo puede quedar más lejos si no cabía más cerca
    if (o.prefer && !errs.length) for (const m of U.alive(u)) if (!o.prefer(m)) {
      let can = false; for (let dx = -8; dx <= 8 && !can; dx += 0.5) for (let dy = -8; dy <= 8 && !can; dy += 0.5) { const c2 = Object.assign(Object.create(Object.getPrototypeOf(m)), m, { x: m.x + dx, y: m.y + dy }); if (o.prefer(c2) && free(m, m.x + dx, m.y + dy)) can = true; }
      if (can) { errs.push('Errata v1.7 de 18.05: cada modelo debe colocarse a 3" o menos del TRANSPORT si es posible'); break; }
    }
  }
  if (o.after) { const e = o.after(); if (e) errs.push(e); }
  if (this.scenario.boarding && this.boardingOverlapError) { const e = this.boardingOverlapError(u); if (e) errs.push(e); }   // Walls y Hatchways son infranqueables: no se puede colocar solapándolos
  if (o.ez && this.boardingSetUpError) { const e = this.boardingSetUpError(u, o); if (e) errs.push(e); }   // Boarding Actions: Entry Zones
  if (errs.length) { for (const m of U.alive(u)) Object.assign(m, saved.get(m.id)); u.location = prevLoc; return { ok: false, errors: [...new Set(errs)] }; }
  return { ok: true };
};
async function setUp(g, u, p, kind, o) {
  for (let i = 0; i < 5; i++) {
    const plan = await g.ask('setUpUnit', p, { unit: u, kind, ...o.info }, () => null); if (!plan) return false;
    const r = g.validateSetUp(u, plan, o); if (r.ok) return true; await g.notify('Colocación no válida: ' + r.errors.join('; '), p);
  }
  return false;
}
// ===== 18 Transportes =====
const slotsOf = (t, u) => { const base = (t.capacity && t.capacity.slots) ? t.capacity.slots(u) : U.alive(u).length; return u.flags && u.flags.transportSlotsFn ? u.flags.transportSlotsFn(u, base) : base; };   // modelos grandes ocupan varios huecos
const capUsed = t => (t.embarked || []).reduce((s, u) => s + slotsOf(t, u), 0);
P.transportOf = u => u.embarkedIn || null;
P.canEmbark = function (u, t, o = {}) {
  if (t.flags && t.flags.noEmbark) return false;   // Deployment Complete: no se puede embarcar tras desembarcar todas
  const tm = U.alive(t)[0]; const cap = t.capacity; if (!cap) return false; if (u.flags.noEmbark) return false;
  const dist = o.dist ?? 3;
  if (!U.alive(u).every(m => U.alive(t).some(x => G.hdist(m, x) <= dist))) return false;
  if (this.tf(u).setUp && !o.ignoreSetUp) return false;
  if (cap.allow && !cap.allow(u)) {   // Authority Of The Inquisition: el líder puede embarcar en cualquier TRANSPORT en el que pueda embarcar su unidad Bodyguard
    const bg = (u.components || []).find(c => c.role === 'bodyguard'); const auth = (u.components || []).some(c => c.role !== 'bodyguard' && c.unit && ((c.unit.sheet && c.unit.sheet.rules && c.unit.sheet.rules.abilities) || []).some(a => /while this model is leading a unit, it can embark within any transport that its bodyguard unit can embark within/i.test(String(a.text || '').replace(/\s+/g, ' '))));
    if (!(auth && bg && cap.allow({ ...u, keywords: bg.keywords, name: bg.name }))) return false; }
  if (cap.extra && !cap.extra(t.embarked || [], u)) return false;   // límites adicionales (Orca: 6 Battlesuits; Orion: 1 Dreadnought)
  return capUsed(t) + slotsOf(t, u) <= cap.n;
};
P.embark = async function (u, t) { u.location = 'embarked'; u.embarkedIn = t; (t.embarked ||= []).push(u); U.alive(u).forEach(m => m.onBattlefield = false); this.tf(u).embarkedPhase = this.turn + ':' + this.phase; await this.trigger('unitEmbarked', u, t); };
P.canDisembark = function (u) {
  const t = u.embarkedIn; if (!t || t.location !== 'battlefield') return false;
  if (u.embarkedPhase === this.turn + ':' + this.phase) return false;                                     // no si embarcó esta fase
  const f = this.tf(t); if (f.fellBack) return false;
  if (f.advanced && !this.disembarkRule(u, 'advance')) return false;                                      // transporte sin avance/retirada (salvo desembarco de choque por efecto)
  return true;
};
// Efectos que cambian el tipo de desembarco (18.06 Assault / 18.07 Shock): reglas registradas en el transporte (flags.disembarkAs)
P.disembarkRule = function (u, after) { const t = u.embarkedIn; if (!t) return null; const uk = U.unitKeywords(u); return ((t.flags && t.flags.disembarkAs) || []).find(r => r.after === after && (!r.kw || r.kw.split(' ').every(k => uk.has(k)))) || null; };
// 18.04 Tactical Disembark: «si puedes colocar tu unidad como se describe, DEBES elegir este modo». Búsqueda voraz de una colocación válida (a 3" del transporte, sin solaparse, sin enganchar, en coherencia).
// true = hay colocación (Tactical obligatorio); false = no se ha encontrado (el jugador decide si de verdad es imposible).
P.tacticalFeasible = function (u, t, dist = 3) {
  const B = this.scenario.board || M.BF, ms = U.alive(u), tm = U.alive(t); if (!tm.length) return false;
  const foes = this.units.filter(x => x.owner !== u.owner && x.location === 'battlefield').flatMap(U.alive), fixed = this.units.filter(x => x !== u && x.location === 'battlefield').flatMap(U.alive);
  const mk = (m, x, y) => Object.assign(Object.create(Object.getPrototypeOf(m)), m, { x, y, z: m.z || 0 });
  const placed = []; const cx = tm.reduce((a, m) => a + m.x, 0) / tm.length, cy = tm.reduce((a, m) => a + m.y, 0) / tm.length;
  const xs = tm.map(m => m.x), ys = tm.map(m => m.y), pad = dist + 3, x0 = Math.min(...xs) - pad, x1 = Math.max(...xs) + pad, y0 = Math.min(...ys) - pad, y1 = Math.max(...ys) + pad;
  for (const m of ms) {
    let best = null, bd = Infinity;
    for (let x = x0; x <= x1; x += 0.5) for (let y = y0; y <= y1; y += 0.5) {
      if (x - m.r < 0 || y - m.r < 0 || x + m.r > B.w || y + m.r > B.h) continue; const c = mk(m, x, y);
      if (!tm.some(q => G.hdist(c, q) + 2 * m.r <= dist + 1e-9)) continue;
      if (fixed.some(q => G.sdist(c, q) < -1e-6) || placed.some(q => G.sdist(c, q) < -1e-6) || foes.some(f => G.within(c, f, 2, 5))) continue;
      const d = placed.length ? Math.min(...placed.map(q => Math.hypot(q.x - x, q.y - y))) : Math.hypot(cx - x, cy - y);
      if (d < bd) { bd = d; best = c; }
    }
    if (!best) return false; placed.push(best);
  }
  const saved = ms.map(m => ({ m, x: m.x, y: m.y, z: m.z, onBattlefield: m.onBattlefield })), prevLoc = u.location;
  ms.forEach((m, i) => { m.x = placed[i].x; m.y = placed[i].y; m.onBattlefield = true; }); u.location = 'battlefield';
  const ok = U.inCoherency(u); saved.forEach(s => Object.assign(s.m, { x: s.x, y: s.y, z: s.z, onBattlefield: s.onBattlefield })); u.location = prevLoc; return ok;
};
P.disembarkMove = async function (u, p, opts = {}) {
  await this.trigger('unitSelectedToDisembark', u, p);
  if (this.offerStratagemWindow && this.stratagems) await this.offerStratagemWindow('disembark.selected', p, { unit: u, active: this.active });   // Aggressive Disembarkation
  const t = u.embarkedIn, tf = this.tf(t), moved = tf.movedKind;
  if (t.enhancement && /^boarding ramps$/i.test(t.enhancement.name)) { const E8 = require('./effects'), eff = { ops: [{ k: 'unit.chargeMod', n: 1 }], target: u, player: u.owner, stratagem: 'Mejora: Boarding Ramps', undo: [], duration: 'turn', turn: this.turn }; (this.activeEffects ||= []).push(eff); E8.applyOps(this, eff); await this.notify(`Boarding Ramps: ${u.name} suma +1 a las tiradas de carga hasta el final del turno.`, u.owner); }
  let mode;
  if (opts.mode) mode = opts.mode;                                                                          // efecto que fija el modo (p. ej. Pilin' Out: rapid disembark)
  else if (opts.dist != null) mode = 'stratagem';                                                              // desembarque por estratagema: distancia/enganche fijados por el texto
  else if (tf.advanced && this.disembarkRule(u, 'advance')) mode = 'shock';                              // 18.07: el transporte avanzó
  else if (tf.movedKind === 'normal' && this.disembarkRule(u, 'normal')) { const r = this.disembarkRule(u, 'normal'); mode = r.forced ? 'assault' : ((await this.ask('selectDisembarkMode', p, { unit: u, options: ['assault', 'rapid'] }, () => 'assault')) === 'rapid' ? 'rapid' : 'assault'); }   // 18.06
  else if (tf.movedKind === 'normal' || tf.movedKind === 'ingress') mode = 'rapid';                              // 18.04 obligatorio
  else mode = null;
  const near = d => (m => U.alive(t).some(x => G.hdist(m, x) + 2 * m.r <= d + 1e-9));
  if (!mode) {
    // Tactical: si se puede colocar a 3"; si no, Combat
    if (this.tacticalFeasible(u, t) || await this.ask('tacticalPossible', p, { unit: u }, () => false)) mode = 'tactical'; else mode = 'combat';   // 18.04: si se puede, es obligatorio
  }
  let dist = opts.dist ?? (mode === 'combat' ? 6 : 3); if (opts.dist == null && mode !== 'combat' && t.flags && t.flags.disembarkWhollyFn) { const dd = t.flags.disembarkWhollyFn(u); if (dd) dist = dd; }   // Speed Of The Kill (Raider)
  if (mode === 'combat') { const h = await A.hazardRollsA(this.ctx(), u, U.alive(u).length); await this.notify(`${u.name}: desembarco de combate, peligro ${h.rolls.join(',')} → ${h.mortal} mortal(es).`, p); await this.flushDestroyed(); if (!U.alive(u).length) return false; }
  const o = { wholly: u.flags.disembarkNear ? (d => (m => U.alive(t).some(x => G.hdist(m, x) <= d + 1e-9)))(dist) : near(dist), allowEngaged: opts.allowEngaged ?? (mode === 'combat'), info: { mode, dist, transport: t },
    each: mode === 'combat' ? m => (this.units.some(e => e.owner !== u.owner && e.location === 'battlefield' && U.alive(e).some(o => G.within(m, o, 2, 5)) && !this.engagedWith(t).includes(e)) ? 'Solo se puede enganchar con unidades con las que el TRANSPORTE está enganchado' : null) : undefined };
  if (mode === 'rapid') { const prior = tf.ingressConstraint; if (prior) o.each = prior; }                  // mismas restricciones que el transporte
  if (t.flags && t.flags.dropPodAway && tf.movedKind === 'ingress') { const prev = o.each; o.each = m => { const bad = this.units.some(e => e.owner !== u.owner && e.location === 'battlefield' && U.alive(e).some(x => G.hdist(m, x) <= t.flags.dropPodAway + 1e-9)); return bad ? `Drop Pod Assault: debe colocarse a más de ${t.flags.dropPodAway}" de todas las unidades enemigas` : (prev ? prev(m) : null); }; }
  if (t.flags && t.flags.termiteAssault && tf.movedKind === 'ingress') { const prev = o.each; o.each = m => { const bad = this.units.some(e => e.owner !== u.owner && e.location === 'battlefield' && U.alive(e).some(x => G.hdist(m, x) <= (t.flags.termiteDist || 9) + 1e-9)); return bad ? `Termite Assault: debe colocarse a más de ${t.flags.termiteDist || 9}" de todos los modelos enemigos` : (prev ? prev(m) : null); }; }   // Termite Assault
  const ok = await setUp(this, u, p, 'disembark', o); delete u.flags.disembarkNear; if (!ok) { return false; }
  t.embarked = t.embarked.filter(x => x !== u); u.embarkedIn = null; u.location = 'battlefield'; this.tf(u).setUp = true; this.tf(u).disembarked = mode; this.tf(u).disembarkedKw = [...U.unitKeywords(t)]; this.tf(u).disembarkedFrom = t;
  await this.trigger('unitDisembarked', u, p); if ((mode === 'rapid' || mode === 'shock') && !(t.flags && t.flags.chargeAfterAnyDisembark) && !(t.flags && t.flags.chargeAfterNormalDisembark && tf.movedKind === 'normal' && U.unitKeywords(u).has('ADEPTUS MECHANICUS')) && !(t.flags && t.flags.chargeAfterNormalDisembarkAny && tf.movedKind === 'normal') && !(t.flags && t.flags.chargeAfterDisembark && U.alive(u).every(m => U.modelKw(m).includes('DEEP STRIKE') || (m.mods && m.mods.deepStrike)))) this.tf(u).noCharge = true;                                   // 18.07: no elegible para declarar una carga hasta fin de turno
  if (mode === 'combat') { u.battleShocked = true; this.tf(u).noCharge = true; }
  if (mode === 'tactical') { const ts = ['normal', 'advance'].filter(x => this.eligibleMoveTypes(u, p).includes(x)); const ty = await this.ask('selectMoveType', p, { unit: u, types: ts }, () => 'normal'); if (ts.includes(ty)) await this.doMove(u, ty, p); }
  return true;
};
// 18.05: transporte destruido: antes de retirarlo, movimiento de desembarco de emergencia de cada unidad embarcada
P.emergencyDisembark = async function (t, p) {
  for (const u of [...(t.embarked || [])]) {
    const h = await A.hazardRollsA(this.ctx(), u, U.alive(u).length, (t.flags && t.flags.embHazardMod) || 0); await this.notify(`${u.name}: desembarco de emergencia, peligro ${h.rolls.join(',')} → ${h.mortal} mortal(es).`, u.owner);
    if (!U.alive(u).length) { u.location = 'gone'; continue; }   // aniquilada por las tiradas de peligro: unidad destruida, no embarcada
    const near = m => t.models.filter(x => x.onBattlefield).some(x => G.hdist(m, x) + 2 * m.r <= 6 + 1e-9);
    const near3 = m => t.models.filter(x => x.onBattlefield).some(x => G.hdist(m, x) <= 3 + 1e-9);   // 18.05 (errata v1.7): a 3" o menos del TRANSPORT si es posible
    u.location = 'battlefield'; const ok = await setUp(this, u, u.owner, 'emergency', { wholly: near, prefer: near3, allowEngaged: true, preferUnengaged: true, info: { mode: 'emergency', dist: 6, near: 3, transport: t } });
    if (!ok) { U.alive(u).forEach(m => { m.destroyed = true; m.onBattlefield = false; }); u.location = 'gone'; continue; } // los que no puedan colocarse, destruidos
    u.embarkedIn = null; u.battleShocked = true; this.tf(u).noCharge = true;
  }
  t.embarked = [];
};
// ===== 20 Reservas estratégicas =====
P.canIngress = function (u) { if (u.embarkedIn) return false; if (u.location !== 'reserves') return false;
  if (this.scenario.boarding && this.entryZones && this.entryZones().length) {   // Boarding Actions: Reinforcements — una unidad por Entry Zone libre; Deep Strike (1 por turno) desde la 2ª ronda
    const deep = U.alive(u).every(m => U.modelKw(m).includes('DEEP STRIKE') || m.mods.deepStrike); const freeEZ = this.entryZones(u.owner).some(z => !this.boardingZoneOccupied(z));
    return (freeEZ && this.round >= 1) || (deep && this.round >= 2 && this._baDeepTurn !== this.turn); }
  return this.round + (u.flags.roundPlus1 ? 1 : 0) >= 2 || !!u.flags.ingressRound1 || !!u.flags.inAmbush; };   // Cult Ambush (v1.7): las unidades en Cult Ambush pueden entrar por las reglas de Strategic Reserves en un turno posterior, incluso en tu primer turno
P.ingressMove = async function (u, p, opts = {}) {
  const sc = this.scenario, B = sc.board || M.BF; const deep = U.alive(u).every(m => U.modelKw(m).includes('DEEP STRIKE') || m.mods.deepStrike);
  await this.trigger('beforeIngress', u, p, opts);
  if (this.offerStratagemWindow) await this.offerStratagemWindow('movement.ingressSelected', p, { unit: u });   // «when a friendly unit is selected to make an ingress move» (Relic Teleportarium)
  if (u.flags.meteoricDescent && (u.flags.meteoricDescent === true || (this.phase === 'movement' && this.active === p)) && opts.awayDist == null && deep && await this.ask('useUnitAbility', p, { unit: u, ability: 'Meteoric Descent', text: 'Descenso meteórico: colocarse a más de 6" (horizontal) de todas las unidades enemigas, pero no podrá declarar carga este turno' }, () => false)) { opts = { ...opts, awayDist: 6, noCharge: true }; }   // Meteoric Descent
  if (u.flags.ingressAway6If8) { opts = { ...opts, awayDist: 6, noChargeIfWithin: 8 }; delete u.flags.ingressAway6If8; }   // Daring Riders (Windrider Host)
  if (u.flags.ingressDark && u.flags.ingressDark.turn === this.turn && this.phase === 'movement' && this.active === p && deep) { const ec = x => x.owner === p && x !== u && x.location === 'battlefield' && U.alive(x).length && (U.unitKeywords(x).has('EMPEROR’S CHILDREN') || U.unitKeywords(x).has("EMPEROR'S CHILDREN")); opts = { ...opts, awayDist: 6, whollyFn: m => this.units.some(x => ec(x) && U.alive(x).some(o => G.hdist(m, o) <= 8 + 1e-9)) }; delete u.flags.ingressDark; }   // Dark Apparitions
  if (u.flags.ingressFlow) { const fm = this.flowOfMagic && this.flowOfMagic[p]; opts = { ...opts, awayDist: 6, whollyFn: fm ? (m => fm.wholly(u, [m])) : (() => false) }; delete u.flags.ingressFlow; }   // Through The Veil
  if (u.flags.ingressHallowed) { const hm = this.players[p].areaWhollyM; opts = { ...opts, awayDist: 6, whollyFn: hm ? (m => hm(m)) : (() => false) }; delete u.flags.ingressHallowed; }   // Hallowed Beacon
  if (u.flags.ingressFocus && deep && opts.awayDist == null) opts = { ...opts, awayDist: 6 };   // Focusing Shrine (BA): Deep Strike a más de 6" de todos los enemigos hasta el final de la fase
  if (u.flags.ingressAway6) { opts = { ...opts, awayDist: 6, noCharge: true }; delete u.flags.ingressAway6; }   // Materialisation Matrices (Hearthguard Covenant)
  const enemy = this.enemies(p), ow = id => G.hdist;
  const wholly = m => { const d = Math.min(m.x, m.y, B.w - m.x, B.h - m.y) - m.r; return deep || d + 2 * m.r <= 6 + 1e-9 && true; };
  const awayD = opts.awayDist == null ? null : (opts.altDist && U.unitHas(u, opts.altKw || 'MONSTER') ? opts.altDist : opts.awayDist);
  const each = awayD != null ? (m => enemy.some(e => U.alive(e).some(o => G.hdist(m, o) <= awayD)) ? `Debe quedar a más de ${awayD}" de todos los enemigos` : null) : m => {
    if (u.flags.dsAfflictedDist && this.phase === 'movement' && this.active === p) { if (enemy.some(e => e._affl && U.alive(e).some(o => G.hdist(m, o) <= u.flags.dsAfflictedDist + 1e-9))) return `Debe quedar a más de ${u.flags.dsAfflictedDist}" de todos los enemigos Afflicted`; if (enemy.some(e => !e._affl && U.alive(e).some(o => G.hdist(m, o) <= 8))) return 'Debe quedar a más de 8" de los demás enemigos'; return null; }   // Death Approaches
    { const dmin = u.flags.ingressMinDistFn ? u.flags.ingressMinDistFn(m) : (u.flags.ingressMinDist || 8); if (enemy.some(e => U.alive(e).some(o => G.hdist(m, o) <= dmin))) return `Debe quedar a más de ${dmin}" de todos los enemigos`; }
    if (this.round + (u.flags.roundPlus1 ? 1 : 0) < 3 && !deep && !u.flags.outflank) { const z = (sc.deployment || [])[1 - p]; if (z && T.pip([m.x, m.y], z)) return 'No puede colocarse en la zona de despliegue enemiga antes de la 3ª ronda'; }
    if (this.round < 3 && deep && false) return null;
    return null;
  };
  const banned = m => { for (const b of (this.setupBans || [])) if (b.owner !== p && (!b.kw || U.unitHas(u, b.kw)) && (!b.when || b.when()) && (b.models ? b.models() : U.alive(b.unit)).some(o => G.hdist(m, o) <= b.dist + 1e-9)) return `No puede colocarse a ${b.dist}" o menos de ${b.unit.name} (efecto activo)`; return null; };
  const each0 = each; const synSq = m => { if (!u.flags.ingressSquirm) return null; const ok = this.units.some(x => x.owner === p && x.location === 'battlefield' && U.alive(x).length && (U.unitKeywords(x).has('SYNAPSE') ? U.alive(x) : U.alive(x).filter(sm => U.modelKw(sm).includes('SYNAPSE'))).some(sm => G.hdist(m, sm) <= 6 + 1e-9)) || (this.synapseExt || []).some(f => { try { return f(u); } catch (e) { return false; } }); return ok ? null : 'Squirming Masses: debe quedar dentro de Synapse Range de tu ejército'; };   // Synapse Range = 6" de un modelo SYNAPSE (armyrules.js synapseRange)
  const each2 = m => banned(m) || each0(m) || synSq(m);
  const baZ = this.scenario.boarding && this.entryZones && this.entryZones(p).length;
  let baMode = null; if (baZ && opts.baForceDeep) baMode = 'deep'; else if (baZ && opts.baForceEZ) baMode = 'ez'; else if (baZ) { const dsOK = deep && this.round >= 2 && this._baDeepTurn !== this.turn, freeEZ = this.entryZones(p).some(z => !this.boardingZoneOccupied(z));
    baMode = dsOK && freeEZ ? ((await this.ask('boardingIngressMode', p, { unit: u, options: ['ez', 'deep'] }, () => 'ez')) === 'deep' ? 'deep' : 'ez') : (dsOK ? 'deep' : 'ez'); }
  const baDeep = baMode === 'deep';
  if (baZ && !baDeep) opts = { ...opts, each: () => null, whollyFn: () => true, ez: true };   // las restricciones de distancia no impiden colocar en una Entry Zone
  const ok = await (async () => { const H = G.hooks; const prevIW = H.ignoreWalls; if (baDeep) H.ignoreWalls = true; try { return await setUp(this, u, p, 'ingress', { ez: !!(baZ && !baDeep), wholly: opts.whollyFn ? opts.whollyFn : (opts.each || awayD != null) ? (() => true) : wholly, each: opts.each || each2, after: opts.after, allowEngaged: !!opts.allowEngaged, info: { dist: awayD ?? 6, deep: awayD != null ? true : deep, stratagem: awayD != null, ez: !!(baZ && !baDeep) } }); } finally { H.ignoreWalls = prevIW; } })();
  if (ok && baDeep && !opts.baForceDeep) this._baDeepTurn = this.turn;
  if (!ok) return false;
  u.location = 'battlefield'; this.tf(u).setUp = true; this.tf(u).movedKind = 'ingress'; this.tf(u).ingressDone = true;
  this.tf(u).noOtherMoveUntilCharge = true; u.arrivedRound = this.round; if (opts.noCharge) this.tf(u).noCharge = true; if (opts.noChargeIfWithin && enemy.some(e => U.alive(e).some(o => U.alive(u).some(m => G.hdist(m, o) <= opts.noChargeIfWithin + 1e-9)))) this.tf(u).noCharge = true;                                    // AFTER MOVING
  for (const e of (u.embarked || [])) { e.location = 'embarked'; }
  this.tf(u).ingressConstraint = each; delete u.flags.ingressMinDist; await this.trigger('unitSetUp', u, p); return true;
};
P.initReserves = function () { this.on('endOfBattle', async g => { for (const u of g.units) if (u.location === 'reserves') { U.alive(u).forEach(m => { m.destroyed = true; m.onBattlefield = false; }); u.location = 'gone'; } });   // 20.01.02: al final del último turno, las reservas estratégicas se destruyen (sin disparar reglas de destrucción)
  this.on('endOfRound', async g => { if (g.round !== 3) return; for (const u of g.units) if (u.location === 'reserves' && !u.flags.inAmbush && !u.flags.rebornExempt && !u.hasIngressed && !u.repositioned && !(u.embarkedIn && u.embarkedIn.hasIngressed)) { U.alive(u).forEach(m => { m.destroyed = true; }); u.location = 'gone'; await g.notify(`${u.name} no llegó de las reservas estratégicas: destruida.`, u.owner); } }); };
// ===== 19 Unidades adjuntas =====
P.attachUnits = function (bodyguard, leader, role) {
  role = role || (leader.sheet && /SUPPORT/i.test(leader.sheet.role || '') ? 'support' : 'leader');   // 24.34: unidades de apoyo (Support)
  bodyguard.components ||= [{ unit: bodyguard, role: 'bodyguard', models: [...bodyguard.models], keywords: [...bodyguard.keywords], name: bodyguard.name }];
  bodyguard.components.push({ unit: leader, role, models: [...leader.models], keywords: [...leader.keywords], name: leader.name });
  for (const m of leader.models) { m.unit = bodyguard; bodyguard.models.push(m); }
  bodyguard.keywords = [...new Set([...bodyguard.keywords, ...leader.keywords])];                            // 19.03 palabras clave de todos los componentes
  bodyguard.attached = true; bodyguard.startingStrength = bodyguard.models.length;
  this.units = this.units.filter(x => x !== leader); leader.merged = bodyguard;
};
// 19.02 T para atacar unidades adjuntas
P.targetToughness = function (u) {
  // Kill Team (Imperial Agents): con modelos de distinta Resistencia se usa la de la mayoría; en empate, la más alta.
  const kt = x => ((x.sheet && x.sheet.rules && x.sheet.rules.abilities) || []).some(a => /^kill team$/i.test(String(a.name).trim()));
  const pick = (pool, killTeam) => { if (!killTeam) return Math.max(...pool.map(m => m.prof.T)); const c = new Map(); pool.forEach(m => c.set(m.prof.T, (c.get(m.prof.T) || 0) + 1)); const best = Math.max(...c.values()); return Math.max(...[...c].filter(([, n]) => n === best).map(([t]) => t)); };
  if (!u.components) return pick(U.alive(u), kt(u));
  const body = u.components.filter(c => c.role === 'bodyguard').flatMap(c => c.models).filter(m => !m.destroyed);
  const pool = body.length ? body : u.components.flatMap(c => c.models).filter(m => !m.destroyed);
  const bg = u.components.find(c => c.role === 'bodyguard');
  return pick(pool, kt(u) || (bg && bg.unit && kt(bg.unit)));
};
module.exports = {};
