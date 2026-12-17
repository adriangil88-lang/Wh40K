'use strict';
const U = require('./unit'), G = require('./geom'), A = require('./attack'), T = require('./terrain'), M = require('./moves');
const { Dice } = require('./dice');
// Núcleo del juego: estado, ronda de batalla (07), fase de mando (08), fase de movimiento (09), objetivos (14), triggers.
class Game {
  constructor(o) {
    this.units = o.units; this.scenario = o.scenario || { areas: [], objectives: [], board: { w: 60, h: 44 } };
    require('./unit').setBoardingScenario(this.scenario);
    this.dice = o.dice || new Dice(o.seed || 1);
    this.askFn = o.ask || (async (k, p, pl, d) => d()); this.notifyFn = o.notify || (async () => {});
    this.players = o.players || [{ cp: 0, name: 'J1' }, { cp: 0, name: 'J2' }];
    // Hook central de PC: toda subida de CP fuera de reglas base (game._cpRule) es "como resultado de una habilidad" (Spy Network)
    this._cpSpies = [];
    this.players.forEach((pl, pi) => { let v = pl.cp || 0; Object.defineProperty(pl, 'cp', { configurable: true, enumerable: true, get: () => v, set: nv => { if (nv > v && this.baNoCP && this.baNoCP(pi)) return; const d = nv - v; v = nv; if (d > 0 && !this._cpRule && this._cpSpies.length) for (const s of this._cpSpies) s(pi, d); } }); });
    this.first = o.first ?? 0; this.round = 0; this.turn = 0; this.active = this.first; this.phase = null; this.step = null;
    this.maxRounds = o.maxRounds || 5; this.hooks = {}; this.log = []; this.stratUse = []; this.over = false; this.destroyedNow = [];
    this.stratagems = o.stratagems || []; if (o.scenario && o.scenario.boarding) { const BS = require('./strat').boardingCore; this.stratagems = [...BS, ...this.stratagems.filter(s => s.boarding && !BS.some(b => b.name === s.name))]; } this.turnFlags = {}; this.battleFlags = { insaneBravery: [false, false] };
  }
  // ctx para attack.js
  ctx() { const g = this; return { dice: this.dice, game: this, ask: (k, p, pl, d) => this.ask(k, p, pl, d), notify: m => this.notify(m), get destroyedNow() { return g.destroyedNow; }, set destroyedNow(v) { g.destroyedNow = v; }, reroll: (kind, player, payload) => this.rerollOffer(kind, player, payload), precisionGroups: (order, atk) => this.precisionGroups(order, atk) }; }
  // ===== «Once per battle» (registro único): cada habilidad con etiqueta «(Once per battle, per unit|army|token)» solo se puede usar una vez, más los usos extra concedidos (Gilded Champion, Superhuman Reserves), nunca dos veces en la misma fase =====
  opbOf(u, name) {
    const srcs = [u].concat((u.components || []).map(c => c.unit)).filter(Boolean);
    for (const x of srcs) for (const a of ((x.sheet && x.sheet.rules && x.sheet.rules.abilities) || [])) { if (String(a.name) !== String(name)) continue; const m = /\(once per battle(?:, per (unit|army|token|model))?\)/i.exec(String(a.label || '')); if (m) return { key: (m[1] && m[1].toLowerCase() === 'army' ? 'A' + u.owner : (u.id != null ? u.id : u.name)) + ':' + name, scope: (m[1] || 'unit').toLowerCase(), unit: u, name }; }
    return null;
  }
  opbEnh(u, name) { return { key: 'A' + u.owner + ':' + name, scope: 'army', unit: u, name }; }   // habilidades de Enhancement «Once per battle, per army»
  opbAvail(key) { const e = (this.opbUses ||= {})[key], n = e ? e.n : 0, extra = (this.opbExtra ||= {})[key] || 0; if (n >= 1 + extra) return false; if (n >= 1 && e.last === this.round + ':' + this.turn + ':' + this.phase) return false; return true; }
  async opbUse(o) { const e = ((this.opbUses ||= {})[o.key] ||= { n: 0, last: null }); e.n++; e.last = this.round + ':' + this.turn + ':' + this.phase; if (this._opb) this._opb.delete((o.unit.id) + ':' + o.name); await this.trigger('onceAbilityUsed', o); if (this.offerStratagemWindow) await this.offerStratagemWindow('ability.usedOnce', o.unit.owner, { unit: o.unit, opb: o, active: this.active }); }
  opbRefund(o) { const e = (this.opbUses || {})[o.key]; if (e && e.n > 0) e.n--; }
  opbGrantExtra(key) { (this.opbExtra ||= {})[key] = ((this.opbExtra || {})[key] || 0) + 1; }
  async ask(kind, player, payload, def) {
    const opb = (kind === 'useUnitAbility' || kind === 'useOncePerBattle') && payload && payload.unit && payload.ability ? this.opbOf(payload.unit, payload.ability) : null;
    if (opb && !this.opbAvail(opb.key)) return false;   // ya usada (o en la misma fase que el uso anterior)
    const r0 = await this.askFn(kind, player, payload, def), r = r0 === undefined ? def() : r0;
    if (opb && r) { await this.opbUse(opb); if (payload) payload.opb = opb; }
    return r;
  }
  async notify(msg, player) { this.log.push(msg); return this.notifyFn(msg, player); }
  env() { return { ignoreVis: (this.baIgnoreVisFns && this.baIgnoreVisFns.length) ? ((A, c) => this.baIgnoreVisFns.some(f => f(A, c))) : null, condDet: (this.activeEffects || []).filter(e => e.condDet && !e.ended).map(e => e.condDet), scenario: (this._actor && this._actor.flags && this._actor.flags.baNoWallVis && this.scenario && this.scenario.boarding) ? Object.assign({}, this.scenario, { walls: [], hatchways: (this.scenario.hatchways || []).map(h => Object.assign({}, h, { open: true })) }) : this.scenario, allModels: this.units.filter(u => u.location === 'battlefield').flatMap(U.alive), turnInfo: { turn: this.turn, prevTurn: this.turn - 1, identified: this.identifiedTerrain && this.identifiedTerrain.turn === this.turn ? this.identifiedTerrain : null } }; }
  on(name, fn) { (this.hooks[name] ||= []).push(fn); }
  async trigger(name, ...args) { for (const f of this.hooks[name] || []) await f(this, ...args); }
  mine(p) { return this.units.filter(u => u.owner === p && U.alive(u).length); }
  bf(p) { return this.units.filter(u => (p === undefined || u.owner === p) && u.location === 'battlefield' && U.alive(u).length); }
  enemies(p) { return this.bf(1 - p); }
  engaged(u) { return U.isEngaged(u, this.units.filter(x => x.location === 'battlefield' && U.alive(x).length)); }
  // 23.02: estar enganchado solo con AIRCRAFT no impide normal/advance
  engagedNoAir(u) { return U.enemiesEngagedWith(u, this.units.filter(x => x.location === 'battlefield' && U.alive(x).length)).filter(e => !U.unitHas(e, 'AIRCRAFT')); }
  // Habilidad Fortification: unidad enemiga enganchada SOLO con FORTIFICATIONS. Devuelve null o {exempt:'PISTOL'|'CLOSE-QUARTERS'}
  fortEngaged(u) { const es = this.engagedWith(u); if (!es.length || !es.every(e => U.unitHas(e, 'FORTIFICATION'))) return null; let ex = 'PISTOL'; for (const e of es) { const ab = ((e.sheet && e.sheet.rules && e.sheet.rules.abilities) || []).find(a => a.name === 'Fortification'); if (!ab) return null; if (/close-quarters/i.test(ab.text)) ex = 'CLOSE-QUARTERS'; } return { exempt: ex }; }
  engagedWith(u) { return U.enemiesEngagedWith(u, this.units.filter(x => x.location === 'battlefield' && U.alive(x).length)); }
  tf(u) { return (u.turn ||= { turnId: -1 }).turnId === this.turn ? u.turn : (u.turn = { turnId: this.turn }); } // banderas por turno
  pf(u) { return (u.phaseF ||= { key: null }).key === this.turn + ':' + this.phase ? u.phaseF : (u.phaseF = { key: this.turn + ':' + this.phase }); }
  // ---- 01.03 jugador activo -----
  setActive(p) { this.active = p; }
  // ---- Destruidos: reglas al destruir (apéndice "Destroyed") -----
  async flushDestroyed() {
    const list = this.destroyedNow; this.destroyedNow = [];
    for (const { m } of list) {
      m.pendingRemoval = true; if (m.silent) continue;
      await this.trigger('modelDestroyed', m);
    }
    for (const { m } of list) { m.onBattlefield = false; m.pendingRemoval = false; }
    for (const u of new Set(list.map(x => x.m.unit))) if (!U.alive(u).length) { u.destroyed = true; await this.trigger('unitDestroyed', u); }
  }
  // ---- 07 Ronda de batalla -----
  startBattle() { this.units.forEach(u => { u.startingStrength = U.alive(u).length; }); }
  async playBattle() {
    if (!this._init) { this._init = true; this.initDefaults(); }
    this.battleStarted = true;
    this.startBattle(); require('./detrules').install(this); require('./armyrules').install(this); require('./unitabil').install(this); require('./psychic').install(this); require('./wazdakka').install(this); if (this.secondaries && !this.secondaries.setup) await this.secondaries.choose(); await this.trigger('startOfBattle');
    for (this.round = 1; this.round <= this.maxRounds && !this.over; this.round++) await this.battleRound();
    await this.trigger('endOfBattle');
  }
  async battleRound() {
    this.active = this.first; await this.trigger('startOfRound', this.round);       // 07.01
    for (const p of [this.first, 1 - this.first]) { if (this.over) break; await this.playerTurn(p); } // 07.02
    this.active = this.first; await this.trigger('endOfRound', this.round);          // 07.03 (1. otras reglas, 2. misión)
    require('./effects').expire(this, 'round');                                      // efectos «hasta el final de la ronda de batalla»
    await this.trigger('missionEndOfRound', this.round);
    this.updateObjectives();
  }
  async playerTurn(p) {
    this.turn++; this.active = p; this.phase = 'start'; await this.trigger('startOfTurn', p);
    const phases = ['command', 'movement', 'shooting', 'charge', 'fight'];
    require('./effects').expire(this, 'nextAnyCommand', p); require('./effects').expire(this, 'nextCommand', p);                              // "hasta el inicio de tu próxima fase de Mando"
    for (const ph of phases) { this.phase = ph; await this.trigger('startOfPhase', ph, p); if (ph === 'shooting') require('./effects').expire(this, 'nextShoot', p); if (ph === 'movement') require('./effects').expire(this, 'nextMovement', p); await this.offerStratagemWindow(ph + '.start', p, { active: p, phase: ph }); await this.offerStratagemWindow(ph + '.start', 1 - p, { active: p, phase: ph }); await this['phase_' + ph](p); await this.offerStratagemWindow(ph + '.end', p, { active: p, phase: ph }); await this.offerStratagemWindow(ph + '.end', 1 - p, { active: p, phase: ph }); await this.trigger('endOfPhase', ph, p); await require('./effects').processEndGains(this); require('./effects').expire(this, 'phase'); if (ph === 'command') { require('./effects').expire(this, 'endNextCommand', p); require('./effects').expire(this, 'endOppCommand', p); } if (this.clearLingering) this.clearLingering(); if (this.resolveDeferredDD) await this.resolveDeferredDD(); this.updateObjectives(); await this.flushDestroyed(); }
    this.phase = 'end'; await this.endOfTurn(p); require('./effects').expire(this, 'turn'); require('./effects').expire(this, 'endOppTurn', p);
  }
  async endOfTurn(p) {
    await this.trigger('endOfTurn', p);                                              // 1. reglas no-misión
    // 03.03 recuperar coherencia en el paso Fin de turno de cada jugador (de ambos jugadores)
    for (const u of this.bf()) if (!U.inCoherency(u)) {
      const removed = []; while (!U.inCoherency(u)) { const ms = U.alive(u); const c = await this.ask('selectModel', u.owner, { group: { models: ms }, reason: 'Coherencia (03.03): elige el modelo que se retira' }, () => ms[ms.length - 1]); const m = ms.includes(c) ? c : ms[ms.length - 1]; m.destroyed = true; m.silent = true; m.onBattlefield = false; removed.push(m); }
      await this.notify(`${u.name}: fuera de coherencia; se retiran ${removed.length} modelo(s) (destruidos sin disparar reglas de destrucción).`, u.owner);
    }
    await this.trigger('missionEndOfTurn', p);                                       // 2. misión
    this.updateObjectives();
  }
  inObjectiveRange(u) { const sc = this.scenario; return (sc.objectives || []).some(o => U.alive(u).some(m => T.inRange(m, o, sc))); }
  updateObjectives() { for (const o of this.scenario.objectives || []) T.updateControl(o, this.units, this.scenario); }
  // ---- 08 Fase de mando -----
  async phase_command(p) {
    await this.trigger('startOfCommand', p);                                         // 08.01
    this._cpRule = true; for (const pl of [0, 1]) { this.players[pl].cp += 1; } this._cpRule = false;                           // 08.02: ambos ganan 1 CP
    await this.notify('Fase de mando: ambos jugadores ganan 1 CP.', p);
    await this.trigger('gainCoreCP', p);
    // 08.03 Battle-shock: unidades del jugador activo ya en battle-shock o a/bajo media fuerza
    await this.offerStratagemWindow('command.battleshockStep', p, { active: p }); await this.offerStratagemWindow('command.battleshockStep', 1 - p, { active: p });   // «Start of the Battle-shock step» (Mob Mentality)
    const base = this.mine(p).filter(u => ['battlefield', 'embarked', 'reserves'].includes(u.location) && U.alive(u).length && (u.battleShocked || U.atOrBelowHalf(u)))   // 01.07: también unidades que no están en el campo (embarcadas / reservas);
    const units = [...base, ...[].concat(...(this.bsExtraFns || []).map(f => f(p) || [])).filter(u => !base.includes(u))].filter(u => u.flags.bsFXTurn !== this.turn);   // Fell Sacrifice: una unidad no hace dos tests de Battle-shock en la misma fase   // p.ej. Creeping Dread (Null Maiden Vigil)
    const wasShocked = new Map(units.map(u => [u, u.battleShocked]));
    for (const u of units) {
      let auto = false;
      auto = await this.offerStratagemWindow('command.battleshock', p, { unit: u }) === 'auto' || !!u.flags.autoBS;
      let r;
      if (auto) { r = { roll: null, success: true }; }
      else { let bs = Array.from({ length: Math.max(2, ...(this.bsDiceFns || []).map(f => f(u) || 0)) }, () => this.dice.d6()); if (this.actOfFaith) { const ch = await this.actOfFaith('battleshock', p, { rolls: bs, unit: u }); if (ch) bs = ch; } const bmod = (this.bsModFns || []).reduce((a, f) => a + (f(u, p) || 0), 0); r = U.battleShockRoll(u, { twoD6: () => bs.reduce((a, b) => a + b, 0) }, bmod);
        // Political Overwatch: «While another OFFICER model is in the same unit as this model, you can re-roll Battle-shock tests taken for that unit.»
        const pol = [u, ...(u.components || []).map(c => c.unit)].some(x => x && x.flags && x.flags.politicalOverwatch && U.alive(x).length) && U.alive(u).filter(m => U.modelKw(m).includes('OFFICER')).length >= 2; const pol2 = pol || (this.bsRerollFns || []).some(f => f(u));
        if (!r.success && pol2 && await this.ask('freeReroll', p, { kind: 'battleshock', roll: r.roll, unit: u }, () => true)) { const bs2 = Array.from({ length: bs.length }, () => this.dice.d6()); r = U.battleShockRoll(u, { twoD6: () => bs2.reduce((a, b) => a + b, 0) }, bmod); await this.notify(`${u.name}: repite el test de Battle-shock → ${r.roll}.`, p); } }
      if (!r.success) await this.trigger('battleShockFailed', u); else await this.trigger('battleShockPassed', u);
      if (r.success && wasShocked.get(u)) u.battleShocked = false;                  // 08.03: deja de estar en battle-shock
      await this.notify(`${u.name}: tirada de battle-shock ${r.roll ?? '(automática)'} → ${r.success ? 'superada' : 'fallada; la unidad está en battle-shock'}.`, p);
    }
    await this.trigger('commandAbilities', p);                                       // 08.04
    await this.trigger('endOfCommand', p); await this.trigger('missionEndOfCommand', p); // 08.05
  }
  // ---- Estratagemas: ventanas (15) ----
  boardingDetStrats() {   // Boarding Actions: estratagemas de los destacamentos elegidos por los jugadores (carga perezosa: net.js fija players[p].detachment tras crear la partida)
    const key = this.players.map(pl => [].concat(pl.detachments || pl.detachment || []).join('|')).join('#'); if (this._bdKey === key) return this._bdList || [];
    const C = require('./strat_catalog'); const list = [];
    this.players.forEach((pl, i) => { for (const dn of [].concat(pl.detachments || pl.detachment || [])) for (const st of C.forBoardingDetachment(dn)) { if (!list.some(x => x.name === st.name && x.detachment === st.detachment)) list.push(st); } });
    this._bdKey = key; this._bdList = list; return list;
  }
  stratagemsFor(window, player, ctx) { if (this.scenario && this.scenario.boarding) { const extra = this.boardingDetStrats().filter(s => !this.stratagems.includes(s)); if (extra.length) this.stratagems = [...this.stratagems.filter(s => !s.boardingDet), ...extra]; } return this.stratagems.filter(s => s.window === window || (s.windows && s.windows.includes(window))); }
  async offerStratagemWindow(window, player, ctx) {
    const strat = require('./strat'); return strat.offerWindow(this, window, player, ctx);
  }
  async rerollOffer(kind, player, payload) { const strat = require('./strat'); return strat.commandReroll(this, kind, player, payload); }
  precisionGroups(order, atk) { return order.filter(g => g.char && g.models.some(m => !m.destroyed && atk.visibleChars && atk.visibleChars.has(m))); }
}
module.exports = { Game };
