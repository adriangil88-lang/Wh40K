'use strict';
const { ASKS, describe } = require('./asks');
const U = require('./unit'), G = require('./geom');
// IA con autoaprendizaje: toda decisión opcional se elige por valores aprendidos (bandit contextual con exploración),
// guardados en `memory` (JSON serializable) y actualizados al final de cada batalla con el resultado.
class AI {
  constructor(player, memory = {}, opts = {}) { this.p = player; this.mem = memory; this.fixedEps = opts.fixedEps ?? null; this.eps = opts.eps ?? 0.15; this.lr = opts.lr ?? 0.2; this.trace = []; this.rng = opts.rng || Math.random; this.minEps = opts.minEps ?? 0.03; this.ctx = opts.ctx || null; }
  // Elección aprendida entre opciones etiquetadas; heurística inicial como prior
  // Elección aprendida entre opciones etiquetadas; heurística inicial como prior.
  // Adaptativa: el valor de cada opción mezcla lo aprendido contra CUALQUIER rival (tabla general) con lo aprendido contra
  // ESTE tipo de rival (tabla `kind@perfil`, perfil = facción + estilo ranged/melee + intensidad de estratagemas); contra un rival
  // conocido pesa más su tabla. La exploración decrece con la experiencia (recocido) pero nunca desaparece.
  pick(kind, options, label = o => String(o), prior = () => 0) {
    if (!options.length) return null; const tab = (this.mem[kind] ||= {}), ctab = this.ctx ? (this.mem[kind + '@' + this.ctx] ||= {}) : null;
    const val = o => { const l = label(o), g = tab[l], c = ctab && ctab[l]; if (!c || !c.n) return (g?.v ?? 0) + prior(o); const w = Math.min(0.8, c.n / (c.n + 3)); return (1 - w) * (g?.v ?? 0) + w * c.v + prior(o); };
    let best = null, bv = -Infinity;
    if (this.rng() < this.epsNow()) best = options[Math.floor(this.rng() * options.length)];
    else for (const o of options) { const v = val(o); if (v > bv) { bv = v; best = o; } }
    this.trace.push([kind, label(best)]); return best;
  }
  epsNow() { if (this.fixedEps != null) return this.fixedEps; const n = (this.mem._meta && this.mem._meta.games) || 0; return Math.max(this.minEps, this.eps * Math.pow(0.97, n)); }
  learn(reward) {
    const upd = (t, l) => { const e = (t[l] ||= { v: 0, n: 0 }); e.n++; e.v += Math.max(this.lr * 0.4, this.lr / Math.sqrt(1 + e.n / 8)) * (reward - e.v); };
    for (const [k, l] of this.trace) { upd(this.mem[k] ||= {}, l); if (this.ctx) upd(this.mem[k + '@' + this.ctx] ||= {}, l); } this.trace = [];
  }
  // Perfil del rival a partir de su lista (conocida al empezar): facción, reparto ranged/melee, nº de modelos
  profileOf(game, opp) {
    const us = game.units.filter(u => u.owner === opp); let rg = 0, ml = 0, mods = 0; const fac = {};
    for (const u of us) { for (const k of (u.keywords || [])) fac[k] = (fac[k] || 0) + 1;
      for (const m of u.models) { mods++; for (const w of (m.weapons || [])) { const d = (Number(String(w.A).replace(/\D.*/, '')) || 3) * (Number(String(w.S).replace(/\D.*/, '')) || 4); if (w.melee) ml += d; else rg += d; } } }
    const generic = /^(INFANTRY|VEHICLE|MONSTER|CHARACTER|BATTLELINE|IMPERIUM|CHAOS|XENOS|MOUNTED|WALKER|EPIC HERO|TRANSPORT|FLY|SMOKE|GRENADES|TITANIC|PSYKER|BEAST|SWARM|DEDICATED TRANSPORT|DEEP STRIKE|TOWERING)$/i;
    const f = Object.entries(fac).filter(([k]) => !generic.test(k)).sort((a, b) => b[1] - a[1])[0];
    return (f ? f[0] : 'X') + ':' + (ml > rg ? 'melee' : 'ranged') + ':' + (mods > 45 ? 'horda' : mods > 20 ? 'media' : 'elite');
  }
  startBattle(game) { this.ctx = this.profileOf(game, 1 - this.p); this.trace = []; return this.ctx; }
  // Al terminar la batalla: recompensa = victoria/derrota y margen de VP; aprende y actualiza metadatos
  endBattle(game) {
    const vp = (game.mission && game.mission.vp) || [0, 0], me = vp[this.p] || 0, op = vp[1 - this.p] || 0;
    const alive = p => game.units.filter(u => u.owner === p).reduce((s, u) => s + u.models.filter(m => !m.destroyed).length, 0), tot = p => game.units.filter(u => u.owner === p).reduce((s, u) => s + u.models.length, 0) || 1;
    const margin = Math.max(-1, Math.min(1, (me - op) / 40)), attr = alive(this.p) / tot(this.p) - alive(1 - this.p) / tot(1 - this.p);
    const win = me > op ? 1 : me < op ? -1 : 0, reward = 0.6 * win + 0.25 * margin + 0.15 * attr;
    this.learn(reward); const mt = (this.mem._meta ||= { games: 0, wins: 0, losses: 0, draws: 0, vs: {} }); mt.games++; if (win > 0) mt.wins++; else if (win < 0) mt.losses++; else mt.draws++;
    const v = (mt.vs[this.ctx] ||= { g: 0, w: 0 }); v.g++; if (win > 0) v.w++;
    return { reward, win, vp: [me, op] };
  }
  static serialize(mem) { return JSON.stringify(mem); }
  static restore(s) { try { const m = JSON.parse(s); return m && typeof m === 'object' ? m : {}; } catch (e) { return {}; } }
  // Manejador de decisiones del motor
  handler(game) {
    const p = this.p, self = this;
    return async (kind, player, pl, def) => {
      if (player !== p) return def();
      const enemies = () => game.enemies(p);
      switch (kind) {
        case 'selectUnitToMove': return self.pick('unitToMove', pl.units, o => o.name, o => 0);
        case 'selectMoveType': {
          const t = pl.types; const eng = t.includes('fallback') && !t.includes('normal');
          return self.pick('moveType', t, x => x, o => (o === 'advance' ? 0.05 : o === 'normal' ? 0.2 : o === 'stationary' ? -0.1 : o === 'fallback' ? -0.2 : 0.1));
        }
        case 'moveUnit': return self.planMove(game, pl);
        case 'selectUnitToDeploy': return self.pick('unitToDeploy', pl.units, o => o.name, o => 0);
        case 'setUpUnit': return pl.kind === 'deploy' ? self.planDeploy(game, pl) : self.planSetUp(game, pl);
        case 'fallbackMode': return self.pick('fallbackMode', pl.modes || ['ordered', 'desperate'], x => x, x => x === 'ordered' ? 0.2 : 0);
        case 'selectUnitToShoot': { const o = pl.units; return o.length ? self.pick('unitToShoot', o, x => x.name, x => 0) : null; }
        case 'selectShootingType': return self.pick('shootType', pl.types, x => x.key || String(x), x => (x.key ? 0.2 : 0));
        case 'selectTarget': { return self.pick('target', pl.options, o => 'any', o => -game.unitDist(pl.unit, o) / 100 + (U.alive(o).length ? 0 : -1) - U.alive(o).reduce((s, m) => s + m.wounds, 0) / 200); }
        case 'explodingHorrors': { const n = pl.max || 0; const opts = []; for (let i = 0; i <= n; i++) opts.push(i); return self.pick('explodeN', opts, x => 'n' + x, x => (x === 0 ? 0 : 0.05 * x)); }
        case 'formlessHorror': return self.pick('formless', [true, false], x => x ? 'y' : 'n', x => (x ? 0.1 : 0));
        case 'pickAbilityOption': return self.pick('abilOpt:' + String(pl.ability || '').slice(0, 20), pl.options, x => String(x), x => 0);
        case 'operateHatchway': return self.pick('operateHatch', [null, ...pl.options], x => x ? 'h' + (x.hatch.open ? 'c' : 'o') : 'none', x => x ? 0.05 : 0.1);
        case 'preventHatchway': return self.pick('preventHatch', [null, ...pl.units], x => x ? 'p' : 'none', x => x ? 0.1 : 0);
        case 'selectEnemyUnit': return self.pick('selEnemyUnit', pl.units, o => String(pl.reason || 'e').slice(0, 24), o => o && o.models ? -U.alive(o).reduce((s, m) => s + m.wounds, 0) / 200 : 0);   // opciones centinela («— ninguna —», hallazgo oráculo B)
        case 'selectFriendlyUnit': return self.pick('selFriendlyUnit', pl.units, o => String(pl.reason || 'f').slice(0, 24), o => 0.05);
        case 'selectUnitToCharge': { const c = pl.units.filter(u => enemies().some(e => game.unitDist(u, e) <= 9)); return self.pick('charge', c.concat([null]), o => o ? 'go' : 'no', o => o ? 0.1 : 0); }
        case 'selectChargeTargets': return [self.pick('chargeTarget', pl.options, o => 'any', o => -game.unitDist(pl.unit, o) / 100 - U.alive(o).reduce((s, m) => s + m.wounds, 0) / 400)];
        case 'selectUnitToFight': return self.pick('unitToFight', pl.units, o => o.name, o => 0);
        case 'pileIn?': case 'consolidate?': return self.pick(kind, [true, false], o => o ? 'yes' : 'no', o => o ? 0.2 : 0);
        case 'selectMeleeTargets': return [{ unit: self.pick('meleeTarget', pl.options, o => 'any', o => -U.alive(o).reduce((s, m) => s + m.wounds, 0) / 200) }];
        case 'useStratagem': { const all = []; for (const o of pl.options) for (const t of (o.targets && o.targets.length ? o.targets : [null])) all.push({ o, t });   // todas las estratagemas y objetivos posibles (antes solo la primera)
          const ch = self.pick('strat:' + pl.window, [null, ...all], x => x ? x.o.name : 'none', x => x ? 0.05 : 0); if (!ch) return null;
          const tgt = ch.t && all.filter(x => x.o === ch.o).length > 1 ? self.pick('stratTarget:' + ch.o.name, all.filter(x => x.o === ch.o), x => x.t && x.t.name ? String(x.t.name) : 'any', x => 0).t : ch.t; return { name: ch.o.name, target: tgt }; }
        case 'commandReroll': { const w = pl.rolls ? pl.rolls.findIndex(r => r <= 2) : -1; return w >= 0 && self.pick('cr', [true, false], String, o => o ? 0.05 : 0) ? w : null; }
        case 'lethalHits': return self.pick('lethalHits', [true, false], o => o ? 'yes' : 'no', o => o ? 0.2 : 0);
        case 'embark?': return self.pick('embark', pl.options.concat([null]), o => (o ? 'yes' : 'no'), o => (o ? -0.02 : 0));   // embarcar o no: aprendido
        case 'passFight': return self.pick('passFight', [true, false], o => o ? 'yes' : 'no', o => o ? 0.1 : 0);
        // ---- misiones (decisiones opcionales aprendidas por autoaprendizaje) ----
        case 'secondaryMode': return self.pick('secMode', pl.options, String, o => (o === 'tactical' ? 0.05 : 0));
        case 'selectFixedMissions': { const a = pl.options.slice(), out = []; while (out.length < (pl.count || 2) && a.length) { const c = self.pick('fixedCard', a, String); out.push(c); a.splice(a.indexOf(c), 1); } return out; }
        case 'whenDrawnDiscard': case 'whenDrawnRedraw': return self.pick('whenDrawn:' + kind, [true, false], String, o => (o ? 0.1 : 0));
        case 'useTunnelIngress': return self.pick('tunnelIngress', [true, false], String, o => (o ? 0.05 : 0));
        case 'useYpSwitch': return self.pick('ypSwitch', [true, false], String, o => (o ? 0.05 : 0));
        case 'useBaffling': return self.pick('baffling', [true, false], String, o => (o ? 0.05 : 0));
        case 'selectBaffleTarget': return self.pick('baffleT', pl.options, o => o.id || o.name, o => 0);
        case 'placeDeathstrikeMarker': return self.pick('dsMarker', pl.candidates || [], c => Math.round(c.x) + ',' + Math.round(c.y), c => c.score || 0);
        case 'placeHomerToken': return self.pick('homerTok', pl.candidates || [], c => Math.round(c.x) + ',' + Math.round(c.y), c => 0);
        case 'battlefieldCommandLeader': return self.pick('bcLeader', pl.options, x => x.name, x => 0);
        case 'explosiveClearanceModel': return self.pick('ecModel', pl.options, x => x.name, x => 0);
        case 'explosiveClearanceWeapon': return self.pick('ecWeapon', pl.options, x => x.name, x => 0);
        case 'boardingIngressMode': return self.pick('baIngressMode', pl.options, x => x, x => 0);
        case 'tacticalUnit': return self.pick('tacUnit', [null, ...pl.units], x => x ? 'u' : 'none', x => x ? 0.05 : 0);
        case 'tacticalManoeuvre': return self.pick('tacMan', pl.options, x => x, x => 0);
        case 'battlefieldCommandAbility': return self.pick('bcAbil', pl.options, x => x, x => 0);
        case 'imprisonedUnit': return self.pick('imprison', pl.units, x => 'u', x => 0);
        case 'guardUnit': return self.pick('guardU', pl.units, x => 'u', x => 0);
        case 'silentInfiltrationUnit': return self.pick('silentInf', [null, ...pl.units], x => x ? 'u' : 'none', x => x ? 0.05 : 0);
        case 'unlockOverrides': return self.pick('unlockOv', [true, false], String, o => (o ? 0.1 : 0));
        case 'corruptObjective': return self.pick('corruptObj', [true, false], String, o => (o ? 0.2 : 0));
        case 'corruptConsequence': return self.pick('corruptCons', pl.options, x => x, x => 0);
        case 'changeLevelUnit': return self.pick('chgLevel', [null, ...pl.units], x => x ? 'u' : 'none', x => x ? 0.05 : 0);
        case 'selectHatchway': return self.pick('doorCtl', [null, ...pl.options], x => x ? 'h' : 'none', x => 0);
        case 'useOverwatchBA': return self.pick('owBA', [true, false], String, o => (o ? 0.1 : 0));
        case 'useUnitAbility': return self.pick('unitAbility', [true, false], String, o => (o ? 0.1 : 0));
        case 'selectWeaponProfile': return self.pick('weaponProfile', pl.options, w => w.name, o => 0);
        case 'throttleChoice': return self.pick('throttle', pl.options, x => x, o => (o === 'Pulse Jet' ? 0.1 : 0));
        case 'usePsychic': return self.pick('psychic', [true, false], String, o => (o ? 0.1 : 0));
        case 'useSurge': return self.pick('surge', [true, false], String, o => (o ? 0.05 : 0));
        case 'changeRollSix': return self.pick('rollSix', [true, false], String, o => (o ? 0.1 : 0));
        case 'freeReroll': return self.pick('freeRr', [true, false], String, o => (o ? 0.1 : 0));
        case 'useYpReroll': return self.pick('ypReroll', [true, false], String, o => (o ? 0.05 : 0));
        case 'useYpWound': return self.pick('ypWound', [true, false], String, o => (o ? 0.05 : 0));
        case 'useOnMySignal': return self.pick('onMySignal', [true, false], String, o => (o ? 0.05 : 0));
        case 'useOncePerBattle': return self.pick('opb:' + (pl.ability || ''), [true, false], String, o => (o ? 0.05 : 0));       // decisión opcional → autoaprendizaje
        case 'useCpReduce': return self.pick('cpred', [true, false], String, o => (o ? 0.2 : 0));
        case 'confirmAfterShootMove': return self.pick('afterShootMove:' + (pl.stratagem || ''), [true, false], String, o => (o ? 0.05 : 0));
        case 'chooseAbilityOption': return self.pick('abilOpt:' + (pl.ability || ''), pl.options, String, () => 0);
        case 'selectBeacon': return self.pick('beacon', pl.options, o => (o.name || 'u'), o => -U.alive(o).length / 100);
        case 'selectTemptingTarget': return self.pick('temptingTarget', pl.options, o => o.role || 'o', o => { const mine = pl.forPlayer; return 0; });
        case 'secondaryReplace': return self.pick('secReplace', [null].concat(pl.options), o => o || 'none', o => (o ? 0 : 0.01));
        case 'secondaryDiscard': return pl.options.filter(o => self.pick('secDiscard:' + o, [true, false], String, x => 0));
        case 'selectMwModel': return self.pick('mwModel', pl.options, o => (o.wounds < o.prof.W ? 'hurt' : 'full') + ':' + (o.prof.W > 1 ? 'multi' : 'single'), o => (o.wounds < o.prof.W ? 0.1 : 0));   // autoaprendizaje: qué modelo sacrifica la IA
        case 'selectGuard': return self.pick('guard', [null].concat(pl.options), o => (o ? 'unit' : 'none'), o => (o ? 0.05 : 0));
        case 'selectAbilityMode': return self.pick('abilMode', pl.options, o => (pl.ability ? String(pl.ability).slice(0, 12) + ':' : '') + String(o).slice(0, 14), o => 0.05);   // el contexto (habilidad) entra en la clave de aprendizaje
        case 'selectObjective': return self.pick('selObj', pl.options || pl.objectives || [], o => o.role || 'o', o => 0.05);
        case 'consecrateObjective': return self.pick('consecrate', pl.options, o => o.role || 'o', o => 0.05);
        case 'selectCondemned': { const n = pl.max || 1; const a = pl.options.slice(), out = []; while (out.length < n && a.length) { const c = self.pick('condemn', a, o => 'any', o => U.alive(o).reduce((s, m) => s + m.wounds, 0) / 200); out.push(c); a.splice(a.indexOf(c), 1); } return out; }
        case 'warCry': return self.pick('warCry', [true, false], String, o => (o ? 0.05 : 0));
        case 'righteousPurpose': { const a = pl.options.slice(), out = []; while (out.length < 3 && a.length) { const c = self.pick('righteous', a.concat([null]), o => (o ? 'u' : 'stop'), o => (o ? 0.03 : 0)); if (!c) break; out.push(c); a.splice(a.indexOf(c), 1); } return out; }
        case 'selectPlague': return self.pick('plague', pl.options, String, o => 0);
        case 'selectObservers': return pl.options.filter(o => self.pick('observer:' + (o.name || 'u'), [true, false], String, x => (x ? 0.05 : 0)));
        case 'selectSpotted': return self.pick('spotted', pl.options, o => 'any', o => U.alive(o).reduce((s, m) => s + m.wounds, 0) / 200);
        case 'selectContract': return self.pick('contract', pl.options, String, o => 0);
        case 'selectContractUnit': return self.pick('contractUnit', pl.options, o => 'any', o => U.alive(o).reduce((s, m) => s + m.wounds, 0) / 200);
        case 'actOfFaith': return self.pick('aof:' + pl.kind, [null].concat(pl.pool.map((v, i) => i)), o => (o === null ? 'no' : 'yes'), o => (o === null ? 0 : 0.02));
        case 'guerrillaAdepts': return self.pick('guerrilla', [true, false], String, o => (o ? 0.03 : 0));
        case 'selectGuerrillaTarget': return self.pick('guerrillaTgt', pl.options, o => 'any', o => U.alive(o).reduce((s, m) => s + m.wounds, 0) / 200);
        case 'empowerChoice': return self.pick('empowerChoice', pl.options, String, o => 0);
        case 'selectPainTarget': return self.pick('painTarget', pl.options, o => o.id || o.name, o => 0);
        case 'selectKatah': return self.pick('katah', pl.options, String, o => (o === '(ninguno)' ? 0 : 0.05));
        case 'selectKatahTarget': return self.pick('katahT', pl.options, o => o.id || o.name, o => 0);
        case 'selectVoidMineModel': return self.pick('voidMine', pl.options, o => o.id, o => (o.nearby || 0) * 0.05);
        case 'selectRitualCaster': return self.pick('ritualCaster', [null].concat(pl.options), o => (o ? o.id : 'none'), o => (o ? 0.05 : 0));
        case 'selectRitual': return self.pick('ritual', pl.options, String, o => (o === '(ninguno)' ? 0 : 0.05));
        case 'selectRitualTarget': return self.pick('ritualT', pl.options, o => o.id || o.name, o => 0);
        case 'channelWarp': return self.pick('channel', [true, false], String, x => (x ? 0.03 : 0));
        case 'selectBondsman': return self.pick('bondsman', [null].concat(pl.options), o => (o ? o.id || o.name : 'none'), o => (o ? 0.05 : 0));
        case 'selectBondsmanTarget': return self.pick('bondsmanT', pl.options, o => o.id || o.name, o => 0);
        case 'selectDoctrine': return self.pick('doctrine', pl.options, String, o => 0);
        case 'assignEnhancement': { const all = []; for (const o of pl.options) for (const u of o.units) all.push({ enhancement: o.enhancement, unit: u });
          const c = self.pick('enhance', [null].concat(all), o => (o ? (o.enhancement.name + '@' + (o.unit.name || o.unit.id)) : 'none'), o => (o ? 0.3 : 0)); return c || null; }
        case 'selectWarlord': return self.pick('warlord', pl.options, o => o.id || o.name, o => 0);
        case 'selectImperative': return self.pick('imperative', pl.options, String, o => 0);
        case 'issueOrder': return self.pick('order', pl.options, String, o => 0);
        case 'selectOrderTarget': return self.pick('orderTarget', pl.options, o => o.id || o.name, o => 0);
        case 'shadowInTheWarp': return self.pick('shadow', [true, false], String, o => (o ? 0.04 : 0));
        case 'selectGateUnit': return self.pick('gate', [null].concat(pl.options), o => (o ? o.id || o.name : 'none'), o => (o ? 0.03 : 0));
        case 'blessingsRoll': return self.pick('blessingsRoll', [true, false], o => o ? 'yes' : 'no', o => o ? 0.2 : 0);
        case 'selectBlessing': return self.pick('blessing', [null].concat(pl.options), o => (o ? o.label : 'none'), o => (o ? 0.05 : 0));
        case 'darkPact': return self.pick('darkPact', [true, false], String, o => (o ? 0.05 : 0));
        case 'selectPactAbility': return self.pick('pactAbil', pl.options, String, o => 0);
        case 'agileManoeuvre': return self.pick('agile', [true, false], String, o => (o ? 0.05 : 0));
        case 'fateReroll': return self.pick('fateReroll', [true, false], String, o => (o ? 0.02 : 0));
        case 'useFateDice': return self.pick('fateUse', [null].concat(pl.options), o => (o === null ? 'none' : String(o)), o => (o !== null ? 0.05 : 0));
        case 'empower': return self.pick('empower', [true, false], String, o => (o ? 0.06 : 0));
        case 'cultAmbush': return self.pick('cultAmbush', [true, false], String, o => (o ? 0.05 : 0));
        case 'selectAmbushUnit': return self.pick('ambushUnit', [null].concat(pl.options), o => (o ? 'u' : 'none'), o => (o ? 0.03 : 0));
        case 'selectAreas': { const a = pl.options.slice(), out = []; while (out.length < (pl.count || 5) && a.length) { const c = self.pick('area', a, o => 'any'); out.push(c); a.splice(a.indexOf(c), 1); } return out; }
        case 'removeOperationMarker': return self.pick('removeMarker', pl.markers, (x, i) => String((x && (x.name || x.id || x.kind)) || 'm'), () => 0);
        // ---- Decisiones opcionales restantes: todas por aprendizaje (bandit contextual); la salida por defecto del motor es el prior ----
        case 'selectWeapons': {   // 04.01: qué armas del modelo disparar
          const ws = pl.options || []; if (ws.length < 2) return def();
          const hz = ws.filter(w => !/HAZARDOUS/i.test(JSON.stringify(w.abilities || w.ab || []))), est = w => (Number(String(w.A).replace(/\D.*/, '')) || 3) * (Number(String(w.S).replace(/\D.*/, '')) || 4) * (Number(String(w.D).replace(/\D.*/, '')) || 1);
          const top = [ws.slice().sort((a, b) => est(b) - est(a))[0]];
          const cands = [{ l: 'todas', v: ws }]; if (hz.length && hz.length < ws.length) cands.push({ l: 'sinHazardous', v: hz }); cands.push({ l: 'mejor', v: top });
          return self.pick('weaponsSel', cands, c => c.l + ':' + (pl.kind || ''), c => (c.l === 'todas' ? 0.1 : 0)).v;
        }
        case 'cqOrOther': { const c = self.pick('cqOrOther', ['otras', 'cq'], x => x, x => (x === 'otras' ? 0.1 : 0)); return c === 'cq' ? pl.cq : pl.other; }
        case 'selectMeleeWeapon': { const est = w => (Number(String(w.A).replace(/\D.*/, '')) || 3) * (Number(String(w.S).replace(/\D.*/, '')) || 4) * (Number(String(w.D).replace(/\D.*/, '')) || 1); return self.pick('meleeWeapon', pl.options, w => w.name, w => est(w) / 400); }
        case 'selectWeaponGroup': { const gs = pl.groups; return self.pick('weaponGroup', gs, g => g.wName || String(g.S) + '/' + g.AP, g => ((g.S || 4) * Math.abs(g.AP || 0)) / 200); }
        case 'takeToSkies': return self.pick('takeToSkies', [false, true], x => String(x), x => (x ? -0.02 : 0));
        case 'selectFightType': return self.pick('fightType', pl.types, x => x, () => 0);
        case 'selectSnapTarget': return self.pick('snapTarget', pl.options, o => o.name, o => 0);
        case 'commandRerollCharge': case 'rerollCharge': case 'rerollAdvance': case 'rerollAttackCount': case 'desperatePact': { const d = !!def(); return self.pick(kind, [d, !d], x => String(x), x => (x === d ? 0.15 : 0)); }
        case 'psychicIgnore': { const d = !!def(); return self.pick(kind, [d, !d], x => String(x), x => (x === d ? 0.2 : 0)); }
        case 'explosivesModel': case 'epicChallengeModel': { const ms = pl.models || []; if (ms.length < 2) return def(); const d = def(); return self.pick(kind, ms, m => (U.modelKw(m).includes('CHARACTER') ? 'C' : '-') + 'W' + ((m.prof && m.prof.W) || 1), m => (m === d ? 0.1 : 0)); }
        case 'selectModel': { const ms = (pl.group && pl.group.models) || pl.models || []; if (ms.length < 2) return def(); const d = def(); return self.pick('selectModel' + (pl.reason ? ':r' : ''), ms, m => (U.modelKw(m).includes('CHARACTER') ? 'C' : '-') + (m.prof && m.wounds < m.prof.W ? 'w' : '-') + 'W' + ((m.prof && m.prof.W) || 1), m => (m === d ? 0.2 : 0)); }
        case 'heroicMode': return self.pick('heroicMode', pl.modes, x => x, x => (x === 'leap' ? 0.05 : 0));
        case 'attachLeader': { const os = pl.options || []; if (!os.length) return def(); const d = def(); const cands = pl.mandatory ? os : [null, ...os]; return self.pick('attachLeader', cands, o => (o ? o.name : 'ninguno'), o => (o === d ? 0.2 : 0)); }
        case 'selectConsolidateTargets': case 'selectPileInTargets': { const os = pl.options || []; if (os.length < 2) return def(); const cands = [{ l: 'todos', v: os }, ...os.map(o => ({ l: o.name, v: [o] }))]; return self.pick(kind, cands, c => c.l, c => (c.l === 'todos' ? 0.1 : 0)).v; }
        case 'chooseAbilityInstance': { const os = pl.options || []; return os.length > 1 ? self.pick(kind, os, o => JSON.stringify([o.name, o.x, o.y]), () => 0) : def(); }
        case 'selectAbility': { const os = pl.options || []; return os.length > 1 ? self.pick(kind, os, o => String(o && o.name || o), () => 0) : def(); }
        case 'allocationOrder': {   // orden de asignación de salvaciones del defensor (el motor valida el orden y recurre al por defecto si no es válido)
          const gs = pl.groups; if (gs.length < 2) return def(); const d = def(), rev = [...d.filter(g => !g.char).reverse(), ...d.filter(g => g.char)], big = [...gs.filter(g => !g.char)].sort((a, b) => b.models.length - a.models.length).concat(gs.filter(g => g.char));
          return self.pick('allocOrder', [{ l: 'defecto', v: d }, { l: 'inverso', v: rev }, { l: 'grandesPrimero', v: big }], c => c.l, c => (c.l === 'defecto' ? 0.2 : 0)).v;
        }
        case 'declareFormations': {   // 20.01 reservas (≤50 % de puntos) y embarcar en TRANSPORTES (18.01: un transporte dedicado sin pasajeros se destruye); todo por aprendizaje
          const mine = (pl.units || []).filter(x => x.owner === p && U.alive(x).length); if (!mine.length) return null;
          const BS = require('./muster').BATTLE_SIZES[String(game.battleSize || '').toUpperCase()], cap = BS ? BS.points * 0.5 : 0, embark = [], used = new Set();
          for (const t of mine.filter(x => x.capacity)) { const c = t.capacity, sl = x => (c.slots ? c.slots(x) : U.alive(x).length); let free = c.n;
            for (let k = 0; k < 3; k++) { const fits = mine.filter(x => x !== t && !x.capacity && !used.has(x.id) && !U.unitHas(x, 'AIRCRAFT') && (!c.allow || c.allow(x)) && sl(x) <= free); if (!fits.length) break;
              const ch = self.pick('embark', [null, ...fits], o => (o ? o.name + '>' + (t.name || '') : 'ninguno'), o => (o ? 0.3 : 0)); if (!ch) break; embark.push([ch.id, t.id]); used.add(ch.id); free -= sl(ch); } }
          const reserves = []; let pts = 0; const ptsOf = x => (x.points || 0) + embark.filter(e => e[1] === x.id).reduce((a, e) => a + ((mine.find(y => y.id === e[0]) || {}).points || 0), 0);
          for (const u of mine.filter(x => !used.has(x.id) && !U.unitHas(x, 'FORTIFICATION') && !U.unitHas(x, 'AIRCRAFT'))) { if (!cap || pts + ptsOf(u) > cap) continue;
            const ds = U.alive(u).every(m => U.modelKw(m).includes('DEEP STRIKE') || (m.mods && m.mods.deepStrike)) || !!(u.sheet && ((u.sheet.rules || {}).core || []).some(cc => /^deep strike/i.test(cc)));
            if (self.pick('reserve', ['campo', 'reserva'], x => (ds ? 'DS:' : '') + u.name + ':' + x, x => (x === 'reserva' ? (ds ? 0.05 : -0.05) : 0)) === 'reserva') { reserves.push(u.id); pts += ptsOf(u); } }
          return { reserves, embark };
        }
        default: {   // decisión genérica del jugador (registro asks.js): elige por autoaprendizaje; el valor por defecto del motor solo actúa de prior
          const reg = ASKS[kind]; if (!reg || !(reg.type === 'yesno' || reg.type === 'one')) return def();
          let d0 = def(); if (d0 && typeof d0.then === 'function') d0 = await d0;
          let desc; try { desc = describe(kind, pl); } catch (e) { return d0; }
          if (reg.type === 'yesno') return self.pick('ask:' + kind, [true, false], x => (x ? 'si' : 'no'), x => (x === !!d0 ? 0.15 : 0));
          const opts = desc.options.map(o => o.value); if (desc.optional) opts.push(null); if (!opts.length) return d0;
          const lab = new Map(desc.options.map(o => [o.value, o.label]));
          const same = (a, b) => a === b || (Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((x, i) => x === b[i]));
          return self.pick('ask:' + kind, opts, o => (o === null ? 'ninguna' : lab.get(o)), o => (same(o, d0) ? 0.15 : 0));
        }
      }
    };
  }
  // Mover todos los modelos hacia un punto (objetivo/enemigo), reduciendo el recorrido hasta que sea válido
  planMove(game, pl) {
    const u = pl.unit, p = u.owner, ms = U.alive(u); const tgt = this.destination(game, u, pl);
    if (!tgt) return null; const maxById = new Map((pl.max || []).map(x => [x.id, x.max]));
    const cx = ms.reduce((s, m) => s + m.x, 0) / ms.length, cy = ms.reduce((s, m) => s + m.y, 0) / ms.length;
    const dx = tgt[0] - cx, dy = tgt[1] - cy, L = Math.hypot(dx, dy) || 1;
    const M = require('./moves'); const tried = [];
    for (const f of [1, .75, .5, .3, .15]) {
      const models = ms.map(m => { const d = Math.min(maxById.get(m.id) ?? 6, L) * f; return { id: m.id, path: [[m.x + dx / L * d, m.y + dy / L * d]] }; });
      const key = JSON.stringify(models); if (tried.includes(key)) continue; tried.push(key);
      // prueba en seco: tryMove aplica; restauramos
      const saved = ms.map(m => ({ m, x: m.x, y: m.y, z: m.z, rot: m.rot }));
      const spec = { maxFor: m => maxById.get(m.id) ?? 6, passMVEnemies: true, passEnemy: () => pl.type === 'fallback' && pl.mode === 'desperate', after: () => (['normal', 'advance', 'fallback'].includes(pl.type) && game.engagedNoAir(u).length) ? 'x' : null };
      const r = M.tryMove(game, u, { models }, spec); saved.forEach(s => Object.assign(s.m, { x: s.x, y: s.y, z: s.z, rot: s.rot }));
      if (r.ok) return { models };
    }
    return null;
  }
  destination(game, u, pl) {
    const p = u.owner, ms = U.alive(u), c = [ms.reduce((s, m) => s + m.x, 0) / ms.length, ms.reduce((s, m) => s + m.y, 0) / ms.length];
    if (pl.type === 'fallback') { const e = game.enemies(p)[0]; if (!e) return null; const em = U.alive(e)[0]; return [c[0] + (c[0] - em.x), c[1] + (c[1] - em.y)]; }
    if (pl.type === 'surge' && pl.objective) return [pl.objective.x, pl.objective.y];
    if (pl.type === 'charge' || pl.type === 'pilein' || pl.type === 'consolidate' || pl.type === 'surge') { const ts = pl.targets || (pl.target ? [pl.target] : game.enemies(p)); const o = ts.flatMap(U.alive).reduce((b, m) => (!b || Math.hypot(m.x - c[0], m.y - c[1]) < b.d ? { m, d: Math.hypot(m.x - c[0], m.y - c[1]) } : b), null); return o ? [o.m.x, o.m.y] : null; }
    const objs = (game.scenario.objectives || []).filter(o => o.controller !== p); const t = this.pick('dest', ['obj', 'enemy'], x => x, o => o === 'obj' && objs.length ? 0.1 : 0);
    const B = game.scenario.board || { w: 60, h: 44 };
    if (t === 'obj' && objs.length) { const near = objs.slice().sort((a, b) => Math.hypot(a.x - c[0], a.y - c[1]) - Math.hypot(b.x - c[0], b.y - c[1])).slice(0, 4);   // objetivo concreto: decisión aprendida (etiqueta = cuadrante del tablero)
      const o = this.pick('destObj', near, x => (x.x < B.w / 2 ? 'W' : 'E') + (x.y < B.h / 2 ? 'N' : 'S'), x => -Math.hypot(x.x - c[0], x.y - c[1]) / 200); return [o.x, o.y]; }
    const es = game.enemies(p).filter(x => U.alive(x).length).sort((a, b) => Math.min(game.unitDist(u, a), 999) - Math.min(game.unitDist(u, b), 999)).slice(0, 3);
    const e = es.length ? this.pick('destEnemy', es, x => (U.unitHas(x, 'VEHICLE') || U.unitHas(x, 'MONSTER')) ? 'big' : U.unitHas(x, 'CHARACTER') ? 'char' : 'troop', x => -Math.min(game.unitDist(u, x), 999) / 200) : null; const em = e && U.alive(e)[0]; return em ? [em.x, em.y] : null;
  }
  // Despliegue: busca una formación en rejilla totalmente dentro de la zona propia
  planDeploy(game, pl) {
    if (game.scenario.boarding && game.entryZones && game.entryZones(pl.unit.owner).length) { const fr = game.ezFree(pl.unit.owner, pl.unit); if (!fr.length) return null; const z = this.pick('ezDeploy', fr, x => x.id || 'z', () => 0); return game.ezCentrePlan(pl.unit, z); }
    const u = pl.unit, p = u.owner, ms = U.alive(u), B = game.scenario.board || { w: 60, h: 44 }, step = 2 * Math.max(...ms.map(m => m.r)) + 0.1, per = Math.max(1, Math.ceil(Math.sqrt(ms.length)));
    const cands = [];
    for (let k = 0; k < 400 && cands.length < 10; k++) {
      const bx = 1 + this.rng() * (B.w - 2), by = 1 + this.rng() * (B.h - 2);
      const models = ms.map((m, i) => ({ id: m.id, x: bx + (i % per) * step, y: by + Math.floor(i / per) * step }));
      if (!models.every((q, i) => game.inOwnZone({ x: q.x, y: q.y, r: ms[i].r }, p))) continue;
      const sv = ms.map(m => ({ m, x: m.x, y: m.y, z: m.z, rot: m.rot, on: m.onBattlefield })), prev = u.location;
      const r = game.validateSetUp(u, { models }, { each: m => game.inOwnZone(m, p) ? null : 'zona' });
      sv.forEach(s => Object.assign(s.m, { x: s.x, y: s.y, z: s.z, rot: s.rot, onBattlefield: s.on })); u.location = prev;
      if (r.ok) cands.push({ models, bx, by });
    }
    if (!cands.length) return null;
    const mid = [B.w / 2, B.h / 2], my = game.inOwnZone ? ms[0] : null;   // despliegue aprendido: etiqueta = tercio de profundidad (hacia el centro) x carril
    const lab = c => { const d = Math.hypot(c.bx - mid[0], c.by - mid[1]), dep = d < Math.hypot(mid[0], mid[1]) / 3 ? 'front' : d < 2 * Math.hypot(mid[0], mid[1]) / 3 ? 'mid' : 'back'; return dep + (c.by < B.h / 3 ? 'N' : c.by > 2 * B.h / 3 ? 'S' : 'C') + (U.unitHas(u, 'VEHICLE') || U.unitHas(u, 'MONSTER') ? '#big' : U.unitHas(u, 'CHARACTER') ? '#char' : ''); };
    return { models: this.pick('deployPos', cands, lab, () => 0).models };
  }
  planSetUp(game, pl) {
    if (pl.ez && game.entryZones) { const zs = game.entryZones(pl.unit.owner).filter(z => !game.boardingZoneOccupied(z)); if (!zs.length) return null; const z = this.pick('ezIngress', zs, x => x.id || 'z', () => 0); return game.ezCentrePlan(pl.unit, z); }
    const u = pl.unit, B = game.scenario.board || { w: 60, h: 44 }, ms = U.alive(u);
    if (pl.transport) {   // desembarco / desembarco de emergencia: colocarse completamente a menos de pl.dist del transporte
      const tms = pl.transport.models.filter(x => x.onBattlefield), prev = u.location, sv = ms.map(m => ({ m, x: m.x, y: m.y, z: m.z, rot: m.rot, on: m.onBattlefield }));
      for (let k = 0; k < 160 && tms.length; k++) {
        const t0 = tms[Math.floor(this.rng() * tms.length)], ang = this.rng() * Math.PI * 2, r0 = (t0.r || 1) + 0.6 + this.rng() * Math.max(0.5, (pl.dist || 3) - 1.5);
        const cx = t0.x + Math.cos(ang) * r0, cy = t0.y + Math.sin(ang) * r0, rr = ms[0] ? (ms[0].r || 0.6) * 2 + 0.15 : 1.4, perRow = Math.max(1, Math.ceil(Math.sqrt(ms.length)));
        const models = ms.map((m, i) => ({ id: m.id, x: Math.min(B0(game).w - 1, Math.max(1, cx + (i % perRow) * rr)), y: Math.min(B0(game).h - 1, Math.max(1, cy + Math.floor(i / perRow) * rr)) }));
        const wholly = m => tms.some(t => G.hdist(m, t) + 2 * m.r <= (pl.dist || 3) + 1e-9);
        const r = game.validateSetUp(u, { models }, { allowEngaged: pl.mode === 'emergency' || pl.mode === 'combat' || pl.kind === 'emergency', wholly, prefer: pl.near ? (m => tms.some(t => G.hdist(m, t) <= pl.near + 1e-9)) : undefined, each: undefined });
        sv.forEach(s => Object.assign(s.m, { x: s.x, y: s.y, z: s.z, rot: s.rot, onBattlefield: s.on })); u.location = prev;
        if (r.ok) return { models };
      }
      // respaldo sistemático (anillos alrededor de cada modelo del transporte): una unidad no debe destruirse porque el muestreo aleatorio no acertó
      for (const t0 of tms) for (let rad = (t0.r || 1) + (ms[0] ? ms[0].r || 0.6 : 0.6) + 0.05; rad <= (t0.r || 1) + (pl.dist || 3); rad += 0.5) for (let a = 0; a < 36; a++) {
        const ang = a / 36 * Math.PI * 2, cx = t0.x + Math.cos(ang) * rad, cy = t0.y + Math.sin(ang) * rad, rr = ms[0] ? (ms[0].r || 0.6) * 2 + 0.15 : 1.4, perRow = Math.max(1, Math.ceil(Math.sqrt(ms.length)));
        const models = ms.map((m, i) => ({ id: m.id, x: Math.min(B0(game).w - 1, Math.max(1, cx + (i % perRow) * rr)), y: Math.min(B0(game).h - 1, Math.max(1, cy + Math.floor(i / perRow) * rr)) }));
        const wholly = m => tms.some(t => G.hdist(m, t) + 2 * m.r <= (pl.dist || 3) + 1e-9);
        const r = game.validateSetUp(u, { models }, { allowEngaged: pl.mode === 'emergency' || pl.mode === 'combat' || pl.kind === 'emergency', wholly, prefer: pl.near ? (m => tms.some(t => G.hdist(m, t) <= pl.near + 1e-9)) : undefined, each: undefined });
        sv.forEach(s => Object.assign(s.m, { x: s.x, y: s.y, z: s.z, rot: s.rot, onBattlefield: s.on })); u.location = prev;
        if (r.ok) return { models };
      }
      return null;
    }
    const cands = [];
    for (let k = 0; k < 60 && cands.length < 8; k++) {
      const edge = Math.floor(this.rng() * 4), t = this.rng(); const bx = [t * B.w, t * B.w, 0.8, B.w - 0.8][edge], by = [0.8, B.h - 0.8, t * B.h, t * B.h][edge];
      const models = ms.map((m, i) => ({ id: m.id, x: Math.min(B.w - 1, Math.max(1, bx + (edge < 2 ? i * 1.3 : 0))), y: Math.min(B.h - 1, Math.max(1, by + (edge >= 2 ? i * 1.3 : 0))) }));
      const sv = ms.map(m => ({ m, x: m.x, y: m.y, z: m.z, rot: m.rot, on: m.onBattlefield })); const prev = u.location;
      const wholly = pl.kind === 'ingress' ? null : (m => game.units.filter(x => x === pl.transport).flatMap(x => x.models).some(t => G.hdist(m, t) + 2 * m.r <= pl.dist));
      const r = game.validateSetUp(u, { models }, { allowEngaged: pl.mode === 'combat' || pl.kind === 'emergency', wholly: pl.kind === 'ingress' ? m => Math.min(m.x, m.y, B.w - m.x, B.h - m.y) - m.r + 2 * m.r <= 6 + 1e-9 : wholly, each: m => game.enemies(u.owner).some(e => U.alive(e).some(o => G.hdist(m, o) <= 8)) && pl.kind === 'ingress' ? 'x' : null });
      sv.forEach(s => Object.assign(s.m, { x: s.x, y: s.y, z: s.z, rot: s.rot, onBattlefield: s.on })); u.location = prev;
      if (r.ok) cands.push({ models, edge, t });
    }
    if (!cands.length) return null;   // llegada desde reservas/ingress: borde y tramo elegidos por aprendizaje
    return { models: this.pick('setUpEdge', cands, c => ['top', 'bottom', 'left', 'right'][c.edge] + (c.t < 1 / 3 ? '1' : c.t < 2 / 3 ? '2' : '3') + (pl.kind || ''), () => 0).models };
  }
}
function B0(game) { return game.scenario.board || { w: 60, h: 44 }; }
module.exports = { AI };
