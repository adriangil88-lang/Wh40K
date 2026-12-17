'use strict';
const addD = (d, x) => { if (typeof d === 'number') return d + x; const m = /^(\d*D[36])([+-]\d+)?$/i.exec(String(d).trim()); if (m) { const k = (m[2] ? +m[2] : 0) + x; return k ? m[1] + (k > 0 ? '+' : '') + k : m[1]; } const n = Number(d); return Number.isFinite(n) ? n + x : (String(d) + (x >= 0 ? '+' : '') + x); };
const U = require('./unit'), G = require('./geom'), A = require('./attack'), T = require('./terrain'), W = require('./weapons');
const { Game } = require('./game'); const P = Game.prototype;
const isMelee = w => w.range === 'Melee' || w.range === 'melee';
const hasAb = (w, n) => W.has(w, n).length > 0;
const kwOf = u => U.unitKeywords(u);
// ---- 04.02 validación de objetivo -----
// v1.7 hallucinating: −6" al alcance (mínimo 6")
const halluc = (u, w) => (u && u.flags && u.flags.baRange6 && typeof w.range === 'number') ? 6 - w.range : (u && u.flags && u.flags.hallucinating && typeof w.range === 'number') ? -Math.min(6, Math.max(0, w.range - 6)) : 0;   // Multi-dimensional Auspex: Range 6"
P.rangeOk = function (m, w, target) { if (isMelee(w)) return false; const rb = (m.unit ? require('./effects').rangeBonus(this, m.unit, w) : 0) + halluc(m.unit, w); return U.alive(target).some(t => t.onBattlefield && G.hdist(m, t) <= w.range + rb + 1e-9); };
P.noteTargeted = function (u, targets) { const k = this.turn + ':' + this.phase; const h = (this.phaseTargets ||= {}); if (h.key !== k) { h.key = k; h.map = new Map(); } for (const t of targets) { if (!h.map.has(t)) h.map.set(t, new Set()); h.map.get(t).add(u); } };
P.targetedByOthers = function (u, t) { const h = this.phaseTargets; if (!h || h.key !== this.turn + ':' + this.phase || !h.map.has(t)) return false; return [...h.map.get(t)].some(a => a !== u); };
P.targetBanned = function (u, t, kind, ctx) { return (this.targetBans || []).some(f => f(u, t, kind, ctx)); };
P.targetError = function (u, m, w, target, ctxShoot) {
  if (this.targetBanned(u, target, 'shoot', ctxShoot)) return 'Un efecto impide elegir a esta unidad como objetivo';
  if (this.baLights) { const L = this.baLights(u, target); if (L && L.blocked) return 'Lights Out: con las luces apagadas no se puede disparar a más de 9"'; }
  if (this.baRangedError && !(typeof w.range === 'string' && /melee/i.test(w.range))) { const e = this.baRangedError(u, m, w, target); if (e) return e; }
  const env = this.env(); const ownEng = this.engagedWith(u).includes(target);
  const eng = u.flags.noEngRange && !isMelee(w) ? this.engagedWith(target).some(x => x !== u) : this.engaged(target);   // efecto: enemigos enganchados con tu unidad no cuentan como enganchados para tus armas a distancia
  if (ctxShoot.kind === 'indirect' && hasAb(w, 'INDIRECT FIRE')) { /* puede no ser visible */ }
  else if (!U.alive(target).some(t => T.visible(m, t, env))) return 'El objetivo no es visible para el modelo';
  { const hu = W.has(w, 'HUNTER'); if (hu.length && !hu.some(a => (a.kw || []).some(k => U.unitKeywords(target).has(k)))) return 'Perfil HUNTER: solo puede elegir como objetivo unidades con la palabra clave indicada'; }
  if (!this.rangeOk(m, w, target)) return 'Fuera del alcance del arma';
  if (!isMelee(w)) for (const op of require('./effects').effectsOn(this, target, 'def.rangeLimit')) if ((!op.kw || U.unitKeywords(target).has(op.kw)) && !(op.ledBy && !(U.alive(op.ledBy).length && (target.components || []).some(c => c.unit === op.ledBy))) && !U.alive(target).some(t => G.hdist(m, t) <= ((op.loneDist && U.unitHas(target, 'LONE OPERATIVE')) ? op.loneDist : op.dist) + 1e-9)) return `El objetivo solo puede ser elegido por modelos a ${(op.loneDist && U.unitHas(target, 'LONE OPERATIVE')) ? op.loneDist : op.dist}" o menos`;
  if (U.unitHas(target, 'LONE OPERATIVE') && !(target.flags && target.flags.noLoneOp) && hasAb(w, 'INDIRECT FIRE') && !target.attached && this.unitDist({ models: [m] }, target) > (target.loneRange ?? 12)) return 'LONE OPERATIVE: no puede ser objetivo de INDIRECT FIRE';
  if (U.unitHas(target, 'AIRCRAFT') && false) return null;
  const mvTarget = U.unitHas(target, 'MONSTER') || U.unitHas(target, 'VEHICLE');
  if (eng && !ownEng && this.fortEngaged(target)) return null;   // Fortification: puede ser objetivo de ataques a distancia
  if (eng) {
    const blastOk = !!(u.flags.blastEngaged || (u.flags.blastEngagedName && u.flags.blastEngagedName.test(String(w.name || '')))) && this.engagedWith(target).every(x => x === u);   // Line-breaker / Siege Shield: BLAST contra unidad enganchada si ninguna otra unidad amiga está enganchada con ella
    if (u.flags.engTarget === target && !isMelee(w)) { if (hasAb(w, 'BLAST') && !blastOk) return 'BLAST no puede apuntar a una unidad enganchada'; return null; }   // Acceptable Losses
    if (ownEng && ctxShoot.kind === 'closequarters') { if (hasAb(w, 'BLAST') && !blastOk) return 'BLAST no puede apuntar a una unidad enganchada'; return null; }
    if (mvTarget) { if (hasAb(w, 'BLAST') && !blastOk) return 'BLAST no puede apuntar a un MONSTER/VEHICLE enganchado'; return null; } // 17.03
    if (u.flags.baLivingFlame && !isMelee(w) && !hasAb(w, 'BLAST') && this.engagedWith(target).some(x => x !== u && x.owner === u.owner && U.unitKeywords(x).has('TZEENTCH') && U.unitKeywords(x).has('LEGIONES DAEMONICA'))) return null;   // BA Living Flame
    if (u.flags.lineOfFire && !isMelee(w) && !hasAb(w, 'BLAST') && U.alive(target).some(t => G.hdist(m, t) <= u.flags.lineOfFire + 1e-9)) return null;   // Line of Fire
    return 'El objetivo está enganchado';
  }
  return null;
};
// ---- 04.01 selección de armas válidas -----
P.shootableWeapons = function (u, m, kind) {
  const ws = (m.weapons || []).filter(w => !isMelee(w)); const mv = U.modelKw(m).includes('MONSTER') || U.modelKw(m).includes('VEHICLE');
  return ws.filter(w => {
    if (w.oneShotUsed) return false;
    if (kind === 'assault') return hasAb(w, 'ASSAULT');
    if (kind === 'closequarters' && !mv) return hasAb(w, 'CLOSE-QUARTERS') || hasAb(w, 'PISTOL');
    return true;
  });
};
// Perfiles de un mismo arma ("Nombre – Perfil"): solo uno por arma y fase de selección.
const wb = w => String(w.name || '').split(/\s[–-]\s/)[0].trim().toLowerCase();
P.oneProfilePerWeapon = async function (p, m, sel) {
  const by = new Map(); for (const w of sel) { const k = wb(w); if (!by.has(k)) by.set(k, []); by.get(k).push(w); }
  const out = [];
  for (const [k, ws] of by) { if (ws.length < 2 || !ws.every(w => /\s[–-]\s/.test(String(w.name || '')))) { out.push(...ws); continue; }
    const pick = await this.ask('selectWeaponProfile', p, { model: m, options: ws }, () => ws[0]); out.push(ws.includes(pick) ? pick : ws[0]); }
  return sel.filter(w => out.includes(w));
};
// ---- Recolección de dados y resolución (04.03) -----
// entries: [{model, weapon, targets:[{unit, attacks?}], kindCtx}]
P.resolveEntries = async function (u, entries, o) {
  const ctx = this.ctx(), p = u.owner; const env = this.env(); let anyAttack = false; this.curAttacker = u; u.flags.hitUnits = new Set(); u.flags.hitWeps = new Map(); u.flags.hitModelWeps = new Map(); u.flags.woundedUnits = new Set(); u.flags.killedUnits = new Set();
  let byTarget = new Map(); const fillBy = () => { byTarget = new Map(); for (const e of entries) for (const t of e.targets) { if (!byTarget.has(t.unit)) byTarget.set(t.unit, []); byTarget.get(t.unit).push({ ...e, tgt: t }); } };
  fillBy();
  let targets = [...byTarget.keys()]; const pending = new Set(targets); this.noteTargeted(u, targets);
  if (o && (o.kind === 'fight' || ['normal', 'assault', 'closequarters'].includes(o.kind)) && (this.phase === 'shooting' || this.phase === 'fight')) {
    const win = (o.kind === 'fight' ? 'fight' : 'shooting') + '.targetsSelected';
    for (const pl of new Set(targets.map(t => t.owner))) await this.offerStratagemWindow(win, pl, { active: this.active, attacker: u, targets: targets.filter(t => t.owner === pl) });
  }
  // Unseen Lurkers: «your opponent can select new targets for the attacking unit's attacks» cuando un objetivo ya elegido deja de ser válido por una restricción de alcance recién activa
  if (o && ['normal', 'assault', 'closequarters'].includes(o.kind) && this.phase === 'shooting' && !o.noRange && entries.some(e => e.targets[0] && require('./effects').effectsOn(this, e.targets[0].unit, 'def.rangeLimit').length)) {
    let changed = false;
    for (const e of [...entries]) { const t0 = e.targets[0] && e.targets[0].unit; if (!t0 || !this.targetError(u, e.model, e.weapon, t0, { kind: o.kind })) continue;
      const poss = this.enemies(p).filter(t => !this.targetError(u, e.model, e.weapon, t, { kind: o.kind }));
      if (!poss.length) { entries.splice(entries.indexOf(e), 1); changed = true; await this.notify(`${u.name}: el objetivo de un ataque ya no es válido y no hay otro; el ataque se pierde.`, p); continue; }
      const t = await this.ask('selectTarget', p, { unit: u, model: e.model, weapon: e.weapon, options: poss, kind: o.kind }, () => poss[0]); e.targets[0] = { unit: poss.includes(t) ? t : poss[0] }; if (e.startCount && !e.startCount.has(e.targets[0].unit)) e.startCount.set(e.targets[0].unit, U.alive(e.targets[0].unit).length); changed = true; }
    if (changed) { fillBy(); targets = [...byTarget.keys()]; pending.clear(); targets.forEach(t => pending.add(t)); this.noteTargeted(u, targets); }
  }
  if (o && o.kind === 'fight' && this.phase === 'fight') await this.offerStratagemWindow('fight.ownTargetsSelected', p, { active: this.active, unit: u, enemyTargets: targets });
  if (o && ['normal', 'assault', 'closequarters'].includes(o.kind) && this.phase === 'shooting') await this.offerStratagemWindow('shooting.ownTargetsSelected', p, { active: this.active, unit: u, enemyTargets: targets });   // «just after a friendly unit has selected its targets»
  await this.trigger('targetsSelected', u, targets, o, entries);                                  // reglas «cuando todos los ataques de la unidad tienen como objetivo…»
  while (pending.size) {
    const tu = await this.ask('selectEnemyUnit', p, { units: [...pending] }, () => [...pending][0]); const tgt = pending.has(tu) ? tu : [...pending][0]; pending.delete(tgt);
    if (!U.alive(tgt).length) continue;                                                  // objetivo ya destruido: se pierden
    const items = byTarget.get(tgt); const groups = new Map();
    for (const it of items) {
      const params = await this.attackParams(u, it, tgt, o, env); const n = it.tgt.n ?? await this.attackCount(it, params, tgt);
      for (let i = 0; i < n; i++) { const a = { ...params.atk, attackerModel: it.model }; const key = JSON.stringify([params.key]); if (!groups.has(key)) groups.set(key, []); groups.get(key).push(a); }
    }
    const rem = [...groups.values()];
    while (rem.length) {
      const g = rem.length === 1 ? rem[0] : await this.ask('selectWeaponGroup', p, { groups: rem }, () => rem[0]);
      rem.splice(rem.indexOf(g) >= 0 ? rem.indexOf(g) : 0, 1);
      g.forEach(a => { a.attackerUnit = u; a.attackerOwner = p; });
      (tgt.flags.attackedBy ||= new Map()).set(u, this.turn + ':' + this.phase);
      const T0 = this.targetToughness(tgt);
      const wBefore = tgt.models.reduce((n, m) => n + Math.max(0, m.wounds || 0), 0), dBefore = tgt.models.filter(m => m.destroyed).length;
      const res = await A.resolveAttackDice(ctx, g, tgt, { T: T0 }); anyAttack = anyAttack || g.length > 0;
      if (tgt.models.filter(m => m.destroyed).length > dBefore) u.flags.killedUnits.add(tgt);   // «un modelo fue destruido por esos ataques»
      if (tgt.models.reduce((n, m) => n + Math.max(0, m.wounds || 0), 0) < wBefore) u.flags.woundedUnits.add(tgt);   // «lost a wound as a result of those attacks»
      if (res && res.hits > 0) { u.flags.hitUnits.add(tgt); const hs = u.flags.hitWeps.get(tgt) || new Set(); g.forEach(a => hs.add(String(a.wName || ''))); u.flags.hitWeps.set(tgt, hs); }   // «unidad impactada por esos ataques»
      await this.trigger('attacksResolved', u, tgt, res);
    }
  }
  await this.trigger('unitAttacksDone', u);
  return anyAttack;
};
// Nº de dados de ataque de un (modelo,arma,objetivo)  — 04.03.2
P.attackCount = async function (it, params, tgt) {
  const w = it.weapon; let n = this.dice.expr(w.A);
  { const un0 = it.unit || (it.model && it.model.unit), pbn = un0 && un0.flags && un0.flags.rrAttCountHalf;   // Point-Blank Devastation: repetir el nº de ataques a media distancia
    if (pbn && params.halfRange && /d/i.test(String(w.A)) && new RegExp(pbn, 'i').test(w.name || '')) {
      const dm = /d(\d)(?:\s*\+\s*(\d+))?/i.exec(String(w.A)), avg = dm ? (+dm[1] + 1) / 2 + (dm[2] ? +dm[2] : 0) : 3.5;
      if (await this.ask('rerollAttackCount', un0.owner, { unit: un0, weapon: w, roll: n }, () => n < avg)) { const n2 = this.dice.expr(w.A); await this.notify(`Point-Blank Devastation: ${un0.name} repite el número de ataques de ${w.name}: ${n} → ${n2}.`, un0.owner); n = n2; } } }
  { const un0 = it.unit || (it.model && it.model.unit), anyRr = un0 && un0.flags && un0.flags.rrAttCountAll, psyRr = it.model && it.model.mods && it.model.mods.rrAttCountPsy && require('./weapons').has(w, 'PSYCHIC').length > 0;   // Repel Boarders / Warp Mastery: repetir la tirada del nº de ataques
    if ((anyRr || psyRr) && /d/i.test(String(w.A))) { const dm = /d(\d)(?:\s*\+\s*(\d+))?/i.exec(String(w.A)), avg = dm ? (+dm[1] + 1) / 2 + (dm[2] ? +dm[2] : 0) : 3.5;
      if (await this.ask('rerollAttackCount', un0.owner, { unit: un0, weapon: w, roll: n }, () => n < avg)) { const n2 = this.dice.expr(w.A); await this.notify(`${anyRr ? 'Repel Boarders' : 'Warp Mastery'}: ${un0.name} repite el número de ataques de ${w.name}: ${n} → ${n2}.`, un0.owner); n = n2; } } }
  if (/d/i.test(String(w.A)) && !isMelee(w)) { const un = it.unit || (it.model && it.model.unit); const rr = (this.activeEffects || []).find(e => !e.ended && e.ops.some(o => o.k === 'rrAttackCount') && e.selected === tgt && un && e.player === un.owner && U.unitKeywords(un).has('DEATH GUARD'));
    if (rr) { const avg = String(w.A).match(/D(\d)/i) ? (+String(w.A).match(/D(\d)/i)[1] + 1) / 2 : 3.5; if (await this.ask('rerollAttackCount', un.owner, { unit: un, weapon: w, roll: n }, () => n < avg)) { const n2 = this.dice.expr(w.A); await this.notify(`${rr.stratagem}: ${un.name} repite el número de ataques de ${w.name}: ${n} → ${n2}.`, un.owner); n = n2; } } } { const as = require('./effects').attacksSet(this, it.unit || (it.model && it.model.unit), w, it.model); if (as != null) n = as; }   // efecto: 'cambia el valor de Ataques a N'
  { const un = it.unit || (it.model && it.model.unit); if (un && un.flags && un.flags.aBonusFn && isMelee(w)) n += un.flags.aBonusFn(it.model, w); }   // auras: +N a la característica A de armas cuerpo a cuerpo
  const nA = n;   // A del arma (antes de bonificaciones): [RAPID FIRE X] con X = A
  { const EF = require('./effects'); n += EF.attacksBonus(this, it.unit || (it.model && it.model.unit), w, it.model, tgt); }   // efectos activos: +N a Ataques
  let nT = it.startCount ? it.startCount.get(tgt) ?? U.alive(tgt).length : U.alive(tgt).length;
  if (this.scenario.boarding && it.model && !isMelee(w) && !(this.explosiveClearance || []).some(e => e.model === it.model && e.weapon === w.name && e.key === this.turn + ':' + this.phase)) { const envB = this.env(); nT = Math.min(nT, U.alive(tgt).filter(t => T.visible(it.model, t, envB)).length); }   // Boarding Actions (Blast Weapons): solo cuentan los modelos visibles para el modelo atacante       // modelos en el objetivo en Select Targets
  const siegeUnit = (it.unit || (it.model && it.model.unit)) && (it.unit || it.model.unit).flags.siegeShieldUnit && this.engagedWith(it.unit || it.model.unit).includes(tgt);   // Siege Shield (unidad): el arma puede perder [BLAST] contra una unidad enganchada con ella
  const bl = (siegeUnit || ((it.unit || (it.model && it.model.unit)) && (it.unit || it.model.unit).flags.noBlast)) ? null : params.abil.BLAST; if (bl) n += (bl[0].x || 1) * Math.floor((tgt.flags && tgt.flags.blastFewer ? Math.min(nT, 4) : nT) / 5);                         // 24.05
  const rf = params.abil['RAPID FIRE']; if (rf && params.halfRange) {
    if (rf[0].x === 'A') n += nA;
    else if (typeof rf[0].x === 'string') {   // [RAPID FIRE D6+3] / [D3]: se tira (nº de ataques generados) y Command Re-roll puede repetir ese dado
      const un = it.unit || (it.model && it.model.unit); let v = this.dice.expr(rf[0].x);
      const rr = un ? await this.rerollOffer('attacks', un.owner, { value: v, expr: rf[0].x, unit: un }) : null; if (rr !== null && rr !== undefined) v = rr;
      await this.notify(`${w.name}: [RAPID FIRE ${rf[0].x}] genera ${v} ataque(s) adicional(es) por modelo.`, un && un.owner); n += v;
    } else n += rf[0].x;
  }                         // 24.30
  let cl = params.abil.CLEAVE; { const ef = require('./effects'); const own = require('./weapons').has(w, 'CLEAVE'); if (ef.effectsOn(this, it.unit || (it.model && it.model.unit), 'atk.cleaveBonus').length && w.range === 'Melee') { const ox = own.length ? own[0].x : 0; cl = [{ x: ox ? ox + 1 : 1 }]; } }
  if (cl && it.singleTarget) n += cl[0].x * Math.floor(nT / 5);           // 24.06
  return n;
};
// Parámetros comunes del ataque: BS/WS, modificadores, habilidades
P.attackParams = async function (u, it, tgt, o, env) {
  const w = it.weapon, m = it.model, melee = isMelee(w), kws = kwOf(tgt);
  const abil = W.applicableAbilities(w, kws);
  for (const a of require('./effects').grantedAbilities(this, u, melee, m, w, tgt)) { if (a.plus) { abil['RAPID FIRE'] = abil['RAPID FIRE'] ? [{ ...abil['RAPID FIRE'][0], x: (typeof abil['RAPID FIRE'][0].x === 'string' ? abil['RAPID FIRE'][0].x : abil['RAPID FIRE'][0].x + 1) }] : [{ name: 'RAPID FIRE', x: 1 }]; } else if (W.applicable(a, kws) && !abil[a.name]) abil[a.name] = [a]; }   // habilidades concedidas por efectos
  for (const k of Object.keys(abil)) if (abil[k].length > 1) { const pick = await this.ask('chooseAbilityInstance', u.owner, { weapon: w, name: k, options: abil[k] }, () => abil[k][0]); abil[k] = [pick]; } // 24.02
  const skNum = v => { const q = /(\d+)/.exec(String(v ?? '')); return q ? +q[1] : 7; };   // «3+» -> 3 (BS/WS 'N/A' o '-' -> 7: solo impacta con crítico; las armas TORRENT impactan automáticamente)
  let skill = skNum(w.skill ?? w.BS ?? w.WS), hitMod = 0, atk = { S: /^\d+$/.test(String(w.S)) ? +w.S : (w.S == null || /^\s*[-–—]?\s*$/.test(String(w.S)) ? 1 : w.S), AP: w.AP || 0, D: (typeof w.D === 'string' && /^\d+$/.test(w.D.trim())) ? +w.D : w.D, wName: w.name, weapon: w, attModel: m, melee, indirectWeapon: !melee && hasAb(w, 'INDIRECT FIRE') };
  const mv = U.modelKw(m).includes('MONSTER') || U.modelKw(m).includes('VEHICLE');
  let halfRange = false, coverBenefit = false;
  if (!melee) {
    halfRange = U.alive(tgt).some(t => G.hdist(m, t) <= (w.range + halluc(m.unit, w)) / 2 + 1e-9);                           // evaluado en Select Targets
    if (m.unit && m.unit.flags && m.unit.flags.rapidFireMaxRange && abil['RAPID FIRE']) halfRange = true;   // Tacticus Firestorm Force: Rapid Fire se aplica hasta el alcance máximo
    { const ah = m.unit && m.unit.flags && m.unit.flags.alwaysHalfRange; if (ah && ah.re.test(String(w.name || '')) && ah.kws.some(k => U.unitHas(tgt, k))) halfRange = true; }   // Close-Range Titan Killer
    // cobertura 13.08 / plunging 22.05
    const fortModels = this.units.filter(f => f.owner === tgt.owner && f.location === 'battlefield' && U.alive(f).length && ((f.sheet && f.sheet.rules && f.sheet.rules.abilities) || []).some(a => { const tx = String(a.text || ''); if (/while an? (?:[a-z]+ )*?infantry model has the benefit of cover as a result of this (?:fortification|terrain feature)/i.test(tx)) return true; if (!/not fully visible to (?:every model in the attacking unit|the attacking model) because of this (?:fortification|unit|[^.,]*? model)/i.test(tx)) return false; const kw = /allocated to an? ([A-Za-z ]+?) model from your army/i.exec(tx) || /targets a friendly ([A-Za-z ]+?) unit/i.exec(tx); return !kw || U.unitKeywords(tgt).has(kw[1].trim().toUpperCase()); })).flatMap(f => U.alive(f)).concat((this.coverBlockers || []).filter(b => !b.eff.ended && tgt.owner === b.owner && (!b.tgtKw || U.unitKeywords(tgt).has(b.tgtKw)) && U.alive(b.src).length).flatMap(b => U.alive(b.src)));   // Sump-Smog Screen / Stalwart Protector: «no totalmente visible por culpa de» los modelos de la unidad
    const cover = T.hasCover(m, tgt, env, { fortModels, noCover: !!tgt.flags.noCover, ignoresCover: !!abil['IGNORES COVER'] || (tgt._icf || []).some(f => f(u)) || require('./effects').effectsOn(this, tgt, 'def.atk').some(op => op.abil === 'IGNORES COVER' && op._eff && u.owner === op._eff.player && (!op.byKw || U.unitKeywords(u).has(op.byKw))) || !!(u.flags.guided && tgt._spotted && tgt._spotted.markerlight), forcedCover: !tgt.flags.noCover && ((this.coverBlockers || []).some(b => b.selfForce && !b.eff.ended && b.src === tgt) || u.flags.wobbled || o.forcedCover || u.flags.attackersGiveCover || (tgt.flags.mastersOfShadow && !U.alive(tgt).some(tm => require('./geom').hdist(m, tm) <= 12 + 1e-9)) || (o.kind === 'indirect' && hasAb(w, 'INDIRECT FIRE')) || (tgt.flags.smokeUntil === this.turn + ':shooting') || (() => { const sm = this.units.filter(f => f !== tgt && f.owner === tgt.owner && f.flags.smokeUntil === this.turn + ':shooting' && U.alive(f).length); if (!sm.length) return false; const ms = new Set(sm.flatMap(f => f.models)); return !T.unitFullyVisible(m, tgt, env) && T.unitFullyVisible(m, tgt, { ...env, allModels: (env.allModels || []).filter(x => !ms.has(x)) }); })() || !!tgt.flags.benefitCover || !!(tgt.flags.coverFn && tgt.flags.coverFn(this, u, m)) || false) });
    const coverBA = !cover && this.scenario.boarding && !isMelee(w) && !abil['IGNORES COVER'] && !tgt.flags.noCover && !U.alive(u).some(a => U.alive(tgt).some(t => T.modelFullyVisible(a, t, env)));   // Boarding Actions (Benefit of Cover): salvo que esté totalmente visible para algún modelo de la unidad atacante
    if (cover || coverBA) { skill += 1; coverBenefit = true; }
    if (T.plunging(m, tgt, env)) skill -= 1;
    // 17.03 / 10.06: -1 al impacto contra MONSTER/VEHICLE enganchados, o MV disparando enganchado
    const tEng = this.engaged(tgt); const mvT = U.unitHas(tgt, 'MONSTER') || U.unitHas(tgt, 'VEHICLE');
    const attackerEng = this.engagedWith(u).length > 0;
    if (u.flags.suppressed && (!u.flags.suppressed.ranged || !isMelee(w)) && (!u.flags.suppressed.srcUnit || (u.flags.suppressed.srcUnit.location === 'battlefield' && U.alive(u.flags.suppressed.srcUnit).length))) hitMod -= 1;   // suppressed: −1 a impactar
    const fort = this.fortEngaged(tgt); if (fort && !isMelee(w) && !(this.engagedWith(u).includes(tgt)) && !hasAb(w, fort.exempt)) hitMod -= 1;   // Fortification
    if (tEng && mvT && !(hasAb(w, 'CLOSE-QUARTERS') && attackerEng && this.engagedWith(u).includes(tgt))) hitMod -= 1;
    else if (o.kind === 'closequarters' && mv && !u.flags.noEngHitPenalty && !(m.mods && m.mods.noEngHitPenalty) && !(hasAb(w, 'CLOSE-QUARTERS') && this.engagedWith(u).includes(tgt))) hitMod -= 1;
    if (this.baLights && !isMelee(w)) { const L = this.baLights(u, tgt); if (L && L.hit) hitMod += L.hit; }   // Lights Out: -1 al impacto a ≤9"
    if (this.scenario.boarding && u.flags.setToDefend && isMelee(w)) hitMod += 1;   // Boarding Actions: Set to Defend
    if (abil.HEAVY && this.heavyOk(u)) hitMod += 1;                                                    // 24.16
    if (o.kind === 'indirect' && hasAb(w, 'INDIRECT FIRE')) { if ((u.flags.indirectNoPenaltyOath && this.oathTarget && this.oathTarget[u.owner] === tgt) || (u.flags.indirectNoPenaltyFn && u.flags.indirectNoPenaltyFn(w))) { /* Specialised Weapon System: ignora la penalización a las tiradas de impacto */ } else { atk.minHit = (u.turn && this.tf(u).stationary && U.alive(tgt).some(t => this.visibleToAnyFriendly(t, u.owner))) ? 4 : 6; atk.noRerollHit = true; } }
    if (o.kind === 'snap' && o.ba) { atk.minHit = u.flags.baOwHit5 ? 5 : 6; }   // BA Focused Response / Methodical Conquest: sin modificar 5+   // Boarding Actions (Set Overwatch): impacta una tirada de impacto sin modificar de 6, sea cual sea la BS/modificadores; crítico solo con 6 sin modificar
    else if (o.kind === 'snap') { let cf = 0; const cfa = ((u.sheet && u.sheet.rules && u.sheet.rules.abilities) || []).find(a => /hits are scored on unmodified hit rolls of 5\+, or on unmodified hit rolls of 4\+ instead if this unit is within 6" of one or more friendly platoon units/i.test(String(a.text || '').replace(/[’‘]/g, "'").replace(/\s+/g, ' ')));
      if (cfa) cf = this.units.some(f => f !== u && f.owner === u.owner && f.location === 'battlefield' && U.alive(f).length && (f.keywords || []).includes('PLATOON') && this.unitDist(u, f) <= 6) ? 4 : 5;
      atk.minHit = Math.min(u.flags.snapMinHit || 6, cf || 6); atk.noRerollHit = true; atk.snapNoCrit = true; }   // 15.09: esos impactos no son críticos
    if (u.flags.hitMinN) atk.minHit = Math.max(atk.minHit || 0, u.flags.hitMinN);   // Firing Line: hace falta una tirada de impacto sin modificar de 5+
    if (u.flags.hitOnly6Vs && u.flags.hitOnly6Vs.has(tgt)) atk.minHit = 6;   // Terrifying Aura: solo impacta una tirada de impacto sin modificar de 6 contra esa unidad, sea cual sea la BS/modificadores
    if (u.flags.hitOnly6) atk.minHit = 6;   // Counterstrategist (Yarrick): solo impacta una tirada de impacto sin modificar de 6
    if (abil.PSYCHIC) { const ign = await this.ask('psychicIgnore', u.owner, { weapon: w }, () => true); if (ign) { hitMod = Math.max(0, hitMod); if (skill > skNum(w.skill)) skill = skNum(w.skill); } }
  } else if (abil.LANCE && this.tf(u).charged && !this.tf(u).noChargeBonus) atk.woundMod = 1;                                          // 24.21
  if (abil.LANCE && !melee && this.tf(u).charged) atk.woundMod = 1;
  if (u.flags.siegeShieldUnit && o.kind === 'closequarters' && this.engagedWith(u).includes(tgt)) { hitMod = Math.max(0, hitMod); if (skill > skNum(w.skill)) skill = skNum(w.skill); }   // Siege Shield (unidad): ignora modificadores a BS y a las tiradas de impactar
  if (abil.MELTA && ((!melee && halfRange) )) atk.D = addD(w.D, abil.MELTA[0].x);
  if (abil.TORRENT) atk.autoHit = true;                                                                 // 24.37
  { const aL = abil['LETHAL HITS'] || abil.LETHAL, aS = abil['SUSTAINED HITS'] || abil.SUSTAINED; if (aL) atk.lethal = true; if (aS) atk.sustained = aS[0].x; }   // 24.23 / 24.36: los datos usan los nombres completos (hallazgo oráculo C: antes nunca se aplicaban)
  if (abil.PSYCHIC && (this._psySyphon || []).some(s => s.owner !== u.owner && s.unit.location === 'battlefield' && U.alive(s.unit).some(x => G.hdist(m, x) <= 12 + 1e-9))) atk.woundMod = (atk.woundMod || 0) - 1;   // P’tarix's Sorcerous Syphon (Aura)
  if (abil.PSYCHIC) atk.psychic = true; if (abil['DEVASTATING WOUNDS'] || abil.DEVASTATING) atk.devastating = true; if (abil['TWIN-LINKED']) atk.twinLinked = true; if (abil.PRECISION || it.model.mods.precisionMelee === this.turn + ':' + this.phase) atk.precision = true;
  if (abil.ANTI) atk.critWound = Math.min(...abil.ANTI.map(a => a.y));
  const critW = abil.ANTI ? abil.ANTI.filter(a => /^NON-/.test(a.x) ? !a.x.slice(4).split('/').some(k => kws.has(k.trim())) : a.x.split('/').some(k => kws.has(k.trim()))).map(a => a.y) : [];
  if (critW.length) atk.critWound = Math.min(...critW); else delete atk.critWound;
  if (it.shieldPen) { hitMod -= 1; atk.woundMod = (atk.woundMod || 0) - 1; }   // Shield Of Honour: el modelo no eligió la unidad protegida como objetivo de TODOS sus ataques
  Object.assign(atk, { skill, baseSkill: skill, hitMod, noSave: false });
  require('./effects').modifyAttack(this, u, tgt, w, atk, melee, it.model);
  if (this.scenario.boarding && !isMelee(w) && (this.explosiveClearance || []).some(e => e.model === m && e.weapon === w.name && e.key === this.turn + ':' + this.phase)) atk.explosiveClearance = true;   // Boarding Actions: Explosive Clearance
  if (coverBenefit && tgt.flags && tgt.flags.urbanWarfare) atk.damageMod = (atk.damageMod || 0) - 1;   // Urban Warfare: −1 al Daño de ataques a distancia si el objetivo tiene Benefit of Cover                                      // efectos activos (estratagemas/habilidades)
  const key = [atk.S, atk.AP, atk.D, atk.skill, atk.hitMod, atk.minHit || 0, !!atk.autoHit, !!atk.lethal, atk.sustained || 0, !!atk.devastating, !!atk.twinLinked, !!atk.precision, !!atk.psychic, atk.critWound || 0, atk.woundMod || 0, !!atk.noRerollHit, atk.failHitMax || 0, atk.dmgSet || 0, atk.damageMod || 0];
  return { atk, key, abil, halfRange };
};
P.heavyOk = function (u) { const f = this.tf(u); return !this.engagedWith(u).length && !f.setUp && !U.alive(u).some(m => m.movedTurn === this.turn && m.movedDist > 3) && this.phase === 'shooting'; }; // 24.16
P.visibleToAnyFriendly = function (t, owner) { const env = this.env(); return this.bf(owner).some(f => U.alive(f).some(m => T.visible(m, t, env))); };
// ---- 10.02 Fase de disparo -----
P.phase_shooting = async function (p) {
  await this.trigger('startOfShooting', p);                                          // 10.01
  await this.offerStratagemWindow('shooting.startOpp', 1 - p, {});                    // Smokescreen
  const eligible = () => this.bf(p).filter(u => !this.pf(u).shotSel && !this.tf(u).noShoot && !(this.tf(u).fellBack && !require('./effects').eligible(u, 'shoot', 'fellback')));   // 09.07: tras Fall Back la unidad NO es elegible para disparar (ni seleccionable) salvo regla expresa (hallazgo oráculo B)
  for (;;) {
    const opts = eligible(); if (!opts.length) break;
    const u = await this.ask('selectUnitToShoot', p, { units: opts, canStop: true }, () => null); if (!u) break;
    if (!opts.includes(u)) continue;
    this.pf(u).shotSel = true;
    await this.offerStratagemWindow('shooting.select', p, { unit: u });
    await this.offerStratagemWindow('shooting.enemySelect', 1 - p, { attacker: u, active: p });   // Emp Grenades
    this.tf(u).shootSelected = true; await this.trigger('unitSelectedToShoot', u, p);
    const types = this.shootingTypes(u), acts = this.availableActions(u, p);   // 16.01: en vez de disparar, la unidad puede iniciar una acción (de misión / secundaria)
    const all = types.concat(acts);
    const type = all.length ? await this.ask('selectShootingType', p, { unit: u, types: all }, () => types[0] || null) : null;
    if (type && type.start && acts.includes(type)) { await type.start(); }
    else if (type && types.includes(type)) { await this.shoot(u, type, {}); await this.offerStratagemWindow('shooting.ownAfterShot', p, { active: p, unit: u }); await this.offerStratagemWindow('shooting.afterShot', 1 - p, { active: p, attacker: u }); }
    this.pf(u).noAction = true;                                                       // tras disparar: no elegible para iniciar acción en la fase
  }
  await this.trigger('endOfShooting', p);                                            // 10.03
};
P.shootingTypes = function (u) {
  if (u.flags.noShootThisPhase === this.turn && this.phase === 'shooting') return [];                    // usó una habilidad «en vez de realizar ataques a distancia»
  const EF = require('./effects'); const f = this.tf(u), eng = !u.flags.noEngRange && this.engagedWith(u).length > 0, adv = !!f.advanced && !EF.eligible(u, 'shoot', 'advanced'); const t = [];
  const ms = U.alive(u); const any = k => ms.some(m => (m.weapons || []).some(w => !isMelee(w) && hasAb(w, k)));
  if (!eng && !adv) t.push('normal');                                                // 10.04
  if (!eng && adv && any('ASSAULT')) t.push('assault');                              // 10.05
  if (eng && !adv && (any('CLOSE-QUARTERS') || any('PISTOL') || U.unitHas(u, 'MONSTER') || U.unitHas(u, 'VEHICLE') || u.flags.cannonade)) t.push('closequarters'); // 10.06 (+Steel Hammer: Ceaseless Cannonade)
  if (!eng && !adv && any('INDIRECT FIRE')) t.push('indirect');                      // 10.07
  if ((f.fellBack && !EF.eligible(u, 'shoot', 'fellback')) || f.noShoot || f.noShootAction) return [];                                                          // 09.07: no elegible para disparar tras retirada
  return t;
};
// Shoot completo (04): selección de armas, objetivos, resolución
P.shoot = async function (u, kind, opts = {}) {
  if (u.flags.shootOnly && !opts.onlyTarget) opts = Object.assign({}, opts, { onlyTarget: u.flags.shootOnly });   // p.ej. Guerrilla Adepts
  const p = u.owner, env = this.env(); const entries = []; const startCount = new Map(); const selected = [];
  let fdAdded = []; if (u.firingDeckX && (u.embarked || []).some(e => U.alive(e).length) && kind !== 'closequarters') fdAdded = await this.firingDeck(u, p, u.firingDeckX);   // 24.14 Firing Deck
  // 04.01 seleccionar armas
  for (const m of U.alive(u).filter(m => !opts.only || opts.only.includes(m))) {
    if (this.tf(u).fellBack && u.flags.fellBackShooters && !u.flags.fellBackShooters(m)) continue;   // Battlesuit Support System: solo los modelos con ese wargear disparan tras Fall Back
    let ws = this.shootableWeapons(u, m, kind); if (opts.onlyWeapon) ws = ws.filter(opts.onlyWeapon);   // p.ej. Servo-Sentry: solo el arma centinela
    const mv = U.modelKw(m).includes('MONSTER') || U.modelKw(m).includes('VEHICLE');
    const choice = await this.ask('selectWeapons', p, { unit: u, model: m, options: ws, kind }, () => ws);
    let sel = (choice || []).filter(w => ws.includes(w));
    if (kind !== 'closequarters' && !mv) { // 24.07: solo CQ o bien otras a distancia
      const cq = sel.filter(w => hasAb(w, 'CLOSE-QUARTERS') || hasAb(w, 'PISTOL')), oth = sel.filter(w => !(hasAb(w, 'CLOSE-QUARTERS') || hasAb(w, 'PISTOL')));
      if (cq.length && oth.length) sel = (await this.ask('cqOrOther', p, { model: m, cq, other: oth }, () => oth)) || oth;
    }
    sel = await this.oneProfilePerWeapon(p, m, sel);                                   // "Before selecting targets for this weapon, select one of its eligible profiles to make attacks with."
    if (sel.length) m.shot = this.phaseKey();
    for (const w of sel) selected.push({ model: m, weapon: w });
  }
  { const oe = u.flags.onlyEnemy; if (oe && oe.key === this.round + ':' + this.turn + ':' + this.phase && !opts.onlyTarget && U.alive(oe.unit).length && selected.some(s => !this.targetError(u, s.model, s.weapon, oe.unit, { kind }))) opts = Object.assign({}, opts, { onlyTarget: oe.unit }); }   // Hungry For Combat / Merciless Fusillade: si ese enemigo es objetivo elegible, solo puede seleccionarse ese
  // 04.02 seleccionar objetivos
  let singleTarget = true; const used = new Set();
  for (const s of selected) {
    const lockT = u.flags.singleTargetAll && used.size ? [...used][0] : null;   // Target Elimination: un único objetivo para todos los ataques
    const poss = this.enemies(p).filter(t => (!opts.onlyTarget || t === opts.onlyTarget) && (!lockT || t === lockT) && !this.targetError(u, s.model, s.weapon, t, { kind }));
    if (!poss.length) continue;
    if (u.flags.allEligibleTargets) {   // Droneport: el arma apunta y resuelve ataques contra todas las unidades enemigas que sean objetivo elegible
      for (const t of poss) { entries.push({ model: s.model, weapon: s.weapon, targets: [{ unit: t }] }); used.add(t); startCount.set(t, U.alive(t).length); }
      continue; }
    const t = await this.ask('selectTarget', p, { unit: u, model: s.model, weapon: s.weapon, options: poss, kind }, () => poss[0]);
    if (!t || !poss.includes(t)) continue;
    entries.push({ model: s.model, weapon: s.weapon, targets: [{ unit: t }] }); used.add(t); startCount.set(t, U.alive(t).length);
  }
  entries.forEach(e => { e.startCount = startCount; e.singleTarget = used.size === 1; });
  const rangedAttacked = entries.length > 0;
  if (rangedAttacked && !u.flags.keepHidden) u.flags.rangedAttackedTurn = this.turn;                         // 13.09 Hidden
  const pdz = e => hasAb(e.weapon, 'PSYCHIC') && (e.targets || []).some(t => t.unit && t.unit.flags && t.unit.flags.psyDominion === this.turn + ':' + this.phase);   // Psychic Dominion
  const hazardous = entries.filter(e => hasAb(e.weapon, 'HAZARDOUS') || u.flags.hazardAll || (u.flags.hazardPsychic && hasAb(e.weapon, 'PSYCHIC')) || pdz(e)).length;
  for (const e of entries) if (hasAb(e.weapon, 'ONE SHOT')) e.weapon.oneShotUsed = true; // 24.26
  const res = await this.resolveEntries(u, entries, { kind, ...opts });
  if (entries.length) this.tf(u).shot = true;                                         // 04.03.04: si ningún modelo hace ataques, la unidad NO ha disparado
  const hazardousNow = entries.filter(e => hasAb(e.weapon, 'HAZARDOUS') || u.flags.hazardAll || (u.flags.hazardPsychic && hasAb(e.weapon, 'PSYCHIC')) || pdz(e)).length;
  if (hazardousNow) {
    const hz = e => hasAb(e.weapon, 'HAZARDOUS') || u.flags.hazardAll || (u.flags.hazardPsychic && hasAb(e.weapon, 'PSYCHIC')) || pdz(e), hm = u.flags.hazardWeaponMod;   // Rites of Thermal Appeasement: +N a las tiradas de Hazard de armas concretas
    const nMod = hm ? entries.filter(e => hz(e) && hm.re.test(String(e.weapon.name || ''))).length : 0;
    if (nMod) { const h2 = await A.hazardRollsA(this.ctx(), u, nMod, hm.n); await this.notify(`${u.name}: [HAZARDOUS] ${h2.rolls.join(',')} (+${hm.n}) → ${h2.mortal} mortal(es).`, p); }
    if (hazardousNow - nMod > 0) { const h = await A.hazardRollsA(this.ctx(), u, hazardousNow - nMod); await this.notify(`${u.name}: [HAZARDOUS] ${h.rolls.join(',')} → ${h.mortal} mortal(es).`, p); } }
  if (!opts.only) await this.shootOnDeath(u);
  await this.flushDestroyed();
  if (fdAdded.length) { const mw = u.models[0].weapons; for (const w of fdAdded) { const i = mw.indexOf(w); if (i >= 0) mw.splice(i, 1); } }   // las armas del Firing Deck solo valen mientras resuelve sus ataques
  this.lastShotTargets = new Set(entries.flatMap(e => (e.targets || []).map(t => t.unit)));
  this.lastShotEntries = entries;
  await this.trigger('afterShooting', u, kind);
  if (!opts.only && u.flags.afterShootMove && U.alive(u).length) { const a = u.flags.afterShootMove; delete u.flags.afterShootMove; const go = !(a.op.ifUnengaged && this.engaged(u)) && await this.ask('confirmAfterShootMove', p, { unit: u, stratagem: a.stratagem, dist: a.op.dist }, () => true); if (go) await require('./effects').applyAsync(this, { target: u, player: p, ops: [a.op], stratagem: a.stratagem, undo: [] }); }
  return res;
};
// 15.09 Snap shooting (Fire Overwatch)
P.snapShoot = async function (u, p, opts) { const prevOW = this._owNow; this._owNow = u; try { return await P.snapShoot0.call(this, u, p, opts); } finally { this._owNow = prevOW; } };   // Ship's Watch (BA): «When doing so» — mientras la unidad dispara Overwatch
P.snapShoot0 = async function (u, p, opts) {
  u.flags.overwatchedTurn = this.turn;   // Firing Line: «has not fired Overwatch this turn»
  if (u.flags.noSnap) { await this.notify(`${u.name} no puede hacer Snap shooting (efecto psíquico).`, p); return true; }
  await this.trigger('snapSelected', u, p);   // «each time an enemy unit is selected to fire Overwatch» (Guerrilla Ambushers)
  const eligible = this.enemies(p).filter(t => ((opts && opts.boarding) || this.unitDist(u, t) <= 24) && t.flags.noOverwatchTurn !== this.turn && !t.flags.noSnapTarget && !this.targetBanned(u, t, 'snap')); const entries = []; const startCount = new Map();
  if (opts && opts.onlyTarget) { const k = eligible.indexOf(opts.onlyTarget); if (k < 0) { await this.notify(`${u.name}: ${opts.onlyTarget.name} no es un objetivo válido para snap shooting.`, p); return true; } eligible.splice(0, eligible.length, opts.onlyTarget); }
  if (!eligible.length) return true;
  const target = await this.ask('selectSnapTarget', p, { unit: u, options: eligible }, () => eligible[0]);
  const env = this.env();
  const ok = eligible.includes(target) && U.alive(target).some(t => U.alive(u).some(m => T.visible(m, t, env)));
  if (!ok) return false;
  for (const m of U.alive(u)) for (const w of (m.weapons || []).filter(w => !isMelee(w) && !w.oneShotUsed)) if (this.rangeOk(m, w, target) && U.alive(target).some(t => T.visible(m, t, env))) entries.push({ model: m, weapon: w, targets: [{ unit: target }] });
  startCount.set(target, U.alive(target).length); entries.forEach(e => { e.startCount = startCount; e.singleTarget = true; });
  if (entries.length && !u.flags.keepHidden) u.flags.rangedAttackedTurn = this.turn;
  await this.resolveEntries(u, entries, { kind: 'snap', ba: !!(opts && opts.boarding) }); await this.flushDestroyed(); this.pf(u).noAction = true; return true;
};
// 15.05 Explosives
P.explosives = async function (u, p) {
  let ms = U.alive(u).filter(m => U.modelKw(m).includes('EXPLOSIVES') || U.modelKw(m).includes('GRENADES')); if (!ms.length && (u.keywords.includes('EXPLOSIVES') || u.keywords.includes('GRENADES'))) ms = U.alive(u); // palabra clave de la ficha (nivel unidad) = la tienen todos sus modelos
  if (!ms.length) return false;
  if (u.flags.noExplosivesTurn === this.turn) return false;   // Grenade Pack Flyover: hasta el final del turno no se puede apuntar a esta unidad con Explosives
  const m = await this.ask('explosivesModel', p, { models: ms }, () => ms[0]); const env = this.env();
  let rngE = 8;
  if (u.flags.gheistskull && !u.flags.gheistskullUsed) { const far = this.enemies(p).filter(e => !this.engaged(e) && U.alive(e).some(t => G.hdist(m, t) <= 18 && T.visible(m, t, env)));
    if (far.some(e => !U.alive(e).some(t => G.hdist(m, t) <= 8)) && await this.ask('useOncePerBattle', p, { unit: u, ability: 'Gheistskull', text: 'Una vez por batalla: Explosives puede apuntar a una unidad enemiga visible a ≤18" en vez de ≤8"' }, () => false)) { rngE = 18; u.flags.gheistskullUsed = true; } }
  const opts = this.enemies(p).filter(e => !this.engaged(e) && U.alive(e).some(t => G.hdist(m, t) <= rngE && T.visible(m, t, env)));
  if (!opts.length) return false; const tgt = await this.ask('selectTarget', p, { unit: u, options: opts, kind: 'explosives' }, () => opts[0]);
  const thr = (u.components || [u]).reduce((a, x) => Math.min(a, (x.flags && x.flags.explosivesOn) || 4), 4); const rolls = this.dice.rollN(6), n = rolls.filter(r => r >= thr).length; await A.mortalWoundsA(this.ctx(), tgt, n); await this.flushDestroyed();
  await this.notify(`EXPLOSIVES: ${rolls.join(',')} → ${n} herida(s) mortal(es) a ${tgt.name}.`, p); this.pf(u).shotSel = true; return true;
};
// 15.06 Crushing Impact
P.crushingImpact = async function (u, p) {
  const eng = this.engagedWith(u); if (!eng.length) return false; const tgt = await this.ask('selectEnemyUnit', p, { units: eng }, () => eng[0]);
  const ms = U.alive(u).filter(m => U.alive(tgt).some(o => G.within(m, o, 2, 5))); const m = await this.ask('selectModel', p, { models: ms }, () => ms[0]);
  const rolls = this.dice.rollN(m.prof.T); const mine = rolls.filter(r => r === 1).length, theirs = Math.min(6, rolls.filter(r => r >= 5).length);
  await A.mortalWoundsA(this.ctx(), u, mine); await A.mortalWoundsA(this.ctx(), tgt, theirs); await this.flushDestroyed();
  await this.notify(`CRUSHING IMPACT: ${rolls.join(',')} → ${mine} a tu unidad, ${theirs} al enemigo.`, p); return true;
};
module.exports = {};

// "si uno o más modelos enemigos son destruidos por esos ataques, elige uno: la unidad de ese modelo hace un test de battle-shock"
{ const _shoot = P.shoot;
  P.shoot = async function (u, kind, opts = {}) {
    this.shootDestroyed = [];
    const r = await _shoot.call(this, u, kind, opts);
    if (!opts.only && this.pendingPostMoves && this.pendingPostMoves.length) { const jobs = this.pendingPostMoves.splice(0); for (const j of jobs) { if (j.turn !== this.turn || j.phase !== this.phase) continue; if (j.att && j.att !== u) { this.pendingPostMoves.push(j); continue; } await require('./effects').runPostMove(this, j); } }
    if (!opts.only && this.pendingShoots && this.pendingShoots.length) { const jobs = this.pendingShoots.splice(0); for (const j of jobs) { if (j.onlyTarget === null && j.unit === u) continue; await require('./effects').runShootNow(this, { ...j, onlyTarget: j.onlyTarget === null ? u : j.onlyTarget }); } }
    const list = (this.shootDestroyed || []).filter(x => x.m.unit && x.m.unit.owner !== u.owner); this.shootDestroyed = null;
    if (u.flags.bsOnKill && list.length) {
      const units = [...new Set(list.map(x => x.m.unit))]; const c = await this.ask('selectEnemyUnit', u.owner, { units, reason: 'battle-shock por modelo destruido' }, () => units[0]); const t = units.includes(c) ? c : units[0];
      const roll = this.dice.twoD6(); const lds = U.alive(t).map(m => m.prof.Ld).filter(x => x != null);
      if (lds.length) { const ok = lds.some(l => roll >= l); if (!ok) { t.battleShocked = true; await this.trigger('battleShockFailed', t); } await this.notify(`${t.name}: test de battle-shock ${roll} → ${ok ? 'superado' : 'fallado'}.`, t.owner); }
      else await this.notify(`${t.name}: sin modelos; no hay test de battle-shock.`, t.owner);
    }
    return r;
  };
}
P.shootOnDeath = async function (attacker) {
  const key = this.phaseKey(); const cand = (this.destroyedNow || []).filter(x => x.m.unit && x.m.unit.flags && (x.m.unit.flags.sofOnDeath !== undefined || x.m.unit.flags.sofOnDeathFn) && x.m.unit.owner !== attacker.owner && x.m.shot !== key && x.m.fought !== key && !x.m.fodDone);
  for (const x of cand) {
    const m = x.m, fn = m.unit.flags.sofOnDeathFn, need = fn ? fn(m) : m.unit.flags.sofOnDeath; if (need == null || (m.unit.flags.sofOnlyAttacker && this.phase !== 'shooting')) continue; m.fodDone = true; const raw = this.dice.d6(); const ok = raw >= need;
    await this.notify(`${m.unit.name}: tirada ${raw} (necesita ${need}+) para que el modelo destruido dispare antes de ser retirado.`, m.unit.owner); if (!ok) continue;
    m.destroyed = false; const wasW = m.wounds; m.wounds = m.unit.flags.sofFullWounds && m.prof && m.prof.W ? m.prof.W : Math.max(1, m.wounds); this.destroyedNow = this.destroyedNow.filter(y => y !== x);
    const types = this.shootingTypes(m.unit); const type = types.length ? await this.ask('selectShootingType', m.unit.owner, { unit: m.unit, types }, () => types[0]) : null;
    if (type && types.includes(type)) await this.shoot(m.unit, type, { only: [m], ...(m.unit.flags.sofOnlyAttacker ? { onlyTarget: attacker } : {}), ...(m.unit.flags.sofWeaponRe ? { onlyWeapon: w => m.unit.flags.sofWeaponRe.test(String(w.name || '')) } : {}) });
    m.shot = key; m.destroyed = true; m.wounds = wasW; this.destroyedNow.push(x);
  }
};

// Ficklefire / All Is Rot / Callous Sacrifice: tras terminar los ataques, tiradas por heridas perdidas o modelos destruidos de enemigos enganchados
P.processRetaliation = async function (log) {
  const A = require('./attack');
  for (const e of log) {
    for (const op of e.R.flags.retaliate || []) {
      const n = op.trig === 'wound' ? e.wounds : (e.destroyed ? 1 : 0);
      for (let i = 0; i < n; i++) {
        if (!U.alive(e.R).length) return; const r = this.dice.d6(); if (r < op.need) continue;
        if (op.res === 'mw') { await this.notify(`${e.R.name}: tirada ${r} → sufre 1 herida mortal.`, e.R.owner); await A.mortalWoundsA(this.ctx(), e.R, 1); }
        else { const ms = U.alive(e.R); const c = await this.ask('selectOwnModel', e.R.owner, { unit: e.R, models: ms, reason: 'un modelo es destruido' }, () => ms[0]); const mm = ms.includes(c) ? c : ms[0]; await this.notify(`${e.R.name}: tirada ${r} → un modelo es destruido.`, e.R.owner); mm.destroyed = true; (this.destroyedNow ||= []).push({ m: mm, byAttack: false }); }
        await this.flushDestroyed();
      }
    }
  }
};
{ const _shoot2 = P.shoot;
  P.shoot = async function (u, kind, opts = {}) { const prev = this.retalLog; this.retalLog = []; const r = await _shoot2.call(this, u, kind, opts); const log = this.retalLog; this.retalLog = prev; if (log.length) await this.processRetaliation(log); return r; }; }
{ const _o = P.shoot; P.shoot = async function (...a) { const prev = this._actor, u = a[0]; if (u && u.models) this._actor = u; try { return await _o.apply(this, a); } finally { this._actor = prev; } }; }   // unidad que actúa (origen de heridas mortales)
