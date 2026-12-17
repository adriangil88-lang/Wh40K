'use strict';
const U = require('./unit'), G = require('./geom'), A = require('./attack'), T = require('./terrain'), M = require('./moves');
const { Game } = require('./game'); const P = Game.prototype;
// ===== Apéndice "Destroyed" + 24.08 Deadly Demise + 18.05 transporte destruido =====
const origFlush = P.flushDestroyed;
P.flushDestroyed = async function () {
  for (let guard = 0; guard < 50 && this.destroyedNow.length; guard++) {
    const list = this.destroyedNow; this.destroyedNow = [];
    // 1) reglas al destruirse (los modelos siguen en el campo hasta resolverlas)
    for (const { m } of list) { m.pendingRemoval = true; if (m.silent) continue;
      const u = m.unit;
      // efecto "no retires ese modelo del campo": si su unidad aún no ha sido elegida para luchar, tirada de dado
      const lAura = (u && !this.tf(u).fought && this.phase === 'fight') ? (this.lingerAuras || []).find(x => x.test(m)) : null;   // Murder-Maker: aura que permite al modelo seguir en el campo
      if (u && u.flags && ((u.flags.lingerOnDeath !== undefined && (!u.flags.lingerModelFn || u.flags.lingerModelFn(m)) && (!u.flags.lingerMeleeOnly || (this.phase === 'fight' && !!m.killedByAtk && !!m.killedByAtk.melee))) || lAura) && !this.tf(u).fought) { const lOn = (u.flags.lingerOnDeath !== undefined && (!u.flags.lingerModelFn || u.flags.lingerModelFn(m)) && (!u.flags.lingerMeleeOnly || (this.phase === 'fight' && !!m.killedByAtk && !!m.killedByAtk.melee))) ? u.flags.lingerOnDeath : lAura.th; const raw = this.dice.d6(); const lb = u.flags.lingerBonus; const r = raw + (lb && (u.flags.doctrines || []).includes(lb.doctrine) ? lb.n : 0) + (u.flags.lingerBonusFn ? u.flags.lingerBonusFn(m) : 0); await this.notify(`${u.name}: tirada ${raw}${r !== raw ? ' (+' + (r - raw) + ')' : ''} (necesita ${lOn}+) para no retirar el modelo destruido.`, u.owner); if (u.flags.lingerMW && raw === 1 && m.killedByAtk && m.killedByAtk.attackerUnit && U.alive(m.killedByAtk.attackerUnit).length) { await this.notify(`${u.name}: sacó 1 → ${m.killedByAtk.attackerUnit.name} sufre 1 herida mortal.`, u.owner); await require('./attack').mortalWoundsA(this.ctx(), m.killedByAtk.attackerUnit, 1, false); }
        if (r >= lOn) { m.lingering = true; } }
      // Machine Wrath: la tirada de Deadly Demise se hace ANTES del desembarco de emergencia para poder usar el estratagema («if you rolled a 6 for its Deadly Demise ability»)
      if (u && !m.silent && U.unitHas(u, 'HEAVY TRANSPORT') && !m.noDeadlyDemise && (m.mods.deadlyDemise ?? m.deadlyDemise) != null && !m.mods.failSafe && !m.mods.ddAuto && !(u.flags && u.flags.ddSix) && this.stratagems.some(d => (d.windows || []).includes('transport.ddSix'))) {
        m.ddPre = this.dice.d6(); if (m.ddPre >= this.ddThr(m)) await this.offerStratagemWindow('transport.ddSix', u.owner, { unit: u, model: m, allowDead: true, active: this.active, ddSix: true }); }
      // TRANSPORT destruido: emergency disembark ANTES de retirarlo (18.03)
      if (u && u.embarked && u.embarked.length && !U.alive(u).length) await this.emergencyDisembark(u, u.owner);
      if (u && !m.silent) await this.offerStratagemWindow('model.destroyed', u.owner, { unit: u, model: m, attacker: (m.killedByAtk && m.killedByAtk.attackerUnit) || null, allowDead: true, active: this.active, last: !U.alive(u).length && list.filter(x => x.m.unit === u).slice(-1)[0].m === m });   // «last»: último modelo de la unidad en destruirse
      // 24.08: tras los desembarcos de emergencia
      const dd0 = m.noDeadlyDemise ? undefined : (m.mods.deadlyDemise ?? m.deadlyDemise); if (m.lingering && dd0 !== undefined && dd0 !== null && !m.mods.failSafe) (this._ddWait ||= []).push({ m, dd: dd0 }); const dd = (m.lingering && !m.mods.failSafe) ? undefined : dd0;   // FAQ v1.7: Fight on Death se resuelve antes que Deadly Demise (esta se resuelve tras luchar, ya retirado el modelo)
      if (m.mods.failSafe) {
        if (dd !== undefined && dd !== null) { const pick = await this.ask('failSafeChoice', m.unit.owner, { model: m }, () => 6); const r = pick === 1 ? 1 : 6; await this.notify(`${m.unit.name}: Fail-Safe Detonator → resultado ${r}.`, m.unit.owner);
          if (r >= this.ddThr(m)) { const near = this.units.filter(x => x.location === 'battlefield' && U.alive(x).some(o => o !== m && G.hdist(m, o) <= 6)); for (const x of near) await A.mortalWoundsA(this.ctx(), x, this.dice.expr(dd)); } }
        else { const near = this.units.filter(x => x.location === 'battlefield' && U.alive(x).some(o => o !== m && G.hdist(m, o) <= 6)); for (const x of near) { const r = this.dice.d6(); await this.notify(`Fail-Safe Detonator: ${x.name} tirada ${r}.`, x.owner); if (r >= 4) await A.mortalWoundsA(this.ctx(), x, this.dice.expr('D3')); } }
      } else
      if (dd !== undefined && dd !== null) await this.ddResolve(m, dd);
      await this.trigger('modelDestroyed', m);
    }
    for (const u of new Set(list.map(x => x.m.unit))) if (u && !U.alive(u).length && !u.destroyedFired && !u.destroyWindowOffered) { u.destroyWindowOffered = true; await this.offerStratagemWindow('unit.destroyed', u.owner, { unit: u, allowDead: true, active: this.active }); }   // "just after a unit is destroyed"
    for (const { m } of list) { if (!m.lingering) m.onBattlefield = false; m.pendingRemoval = false; }
    for (const u of new Set(list.map(x => x.m.unit))) if (!U.alive(u).length && !u.destroyedFired) { u.destroyedFired = true; u.destroyed = true; if (u.location === 'battlefield') u.location = 'gone'; await this.trigger('unitDestroyed', u); }
  }
};
// ===== 21.02 Surge move =====
P.surgeMove = async function (u, p, maxDist) {
  if (u.flags.surgeFixed) maxDist = u.flags.surgeFixed;   // Berzerker's Wrath: sin tirada, hasta N"
  if (u.battleShocked || this.engaged(u) || this.tf(u).moved) return false;                 // 21.02 elegible si: no battle-shock, sin enganchar, no ha movido esta fase
  const foes = this.enemies(p).filter(e => !U.unitHas(e, 'AIRCRAFT') || U.alive(u).some(m => U.modelKw(m).includes('FLY')));
  if (!foes.length) return false; const d = Math.min(...foes.map(e => this.unitDist(u, e))); const target = foes.find(e => this.unitDist(u, e) === d);   // BEFORE MOVING: el surge target es la unidad enemiga más cercana
  // Fist of the God-Emperor: «instead of selecting a surge target, you can select the closest objective to that unit» (flag surgeObjective)
  let objective = null;
  if (u.flags.surgeObjective) { const cx = U.alive(u).reduce((s, m) => s + m.x, 0) / U.alive(u).length, cy = U.alive(u).reduce((s, m) => s + m.y, 0) / U.alive(u).length;
    const objs = (this.scenario.objectives || []).slice().sort((a, b) => Math.hypot(a.x - cx, a.y - cy) - Math.hypot(b.x - cx, b.y - cy));
    if (objs.length && await this.ask('useUnitAbility', p, { unit: u, ability: 'Surge hacia el objetivo', text: `${u.name}: en lugar de elegir un surge target, puedes elegir el objetivo más cercano; cada modelo terminará el movimiento lo más cerca posible de él.` }, () => false)) objective = objs[0]; }
  const all = this.units.filter(x => x.location === 'battlefield' && U.alive(x).length);
  const engT = (m, t) => U.alive(t).some(o => G.within(m, o, 2, 5));
  const spec = { maxFor: () => maxDist, passMVEnemies: true,
    // WHILE MOVING: cada modelo debe terminar enganchado con el surge target si es posible; si no, lo más cerca posible de él (tolerancia de 1" por bloqueos de peana/terreno)
    while: saved => { for (const m of U.alive(u)) { const s = saved.get(m.id); if (!s) continue; const st = { ...s, r: m.r, len: m.len, h: m.h };
        if (objective) { const d0 = Math.max(0, Math.hypot(st.x - objective.x, st.y - objective.y) - m.r), d1 = Math.max(0, Math.hypot(m.x - objective.x, m.y - objective.y) - m.r); if (d1 > d0 - Math.min(maxDist, d0) + 1 + 1e-9) return 'Cada modelo debe terminar el surge lo más cerca posible del objetivo elegido'; continue; }
        if (engT(m, target)) continue; const d0 = Math.min(...U.alive(target).map(o => G.hdist(st, o))), d1 = Math.min(...U.alive(target).map(o => G.hdist(m, o)));
        if (d1 > Math.max(2, d0 - maxDist) + 1 + 1e-9) return 'Cada modelo debe terminar el surge enganchado con el surge target si es posible, o lo más cerca posible de él'; } return null; },
    after: () => { const e = U.enemiesEngagedWith(u, all); if (objective ? e.length : e.some(x => x !== target)) return 'No puede quedar enganchada con unidades que no son el surge target'; return null; } };
  const ok = await this.runMove(u, p, 'surge', spec, objective ? { objective } : { target });
  if (ok) { this.tf(u).moved = true; this.tf(u).noMoreMove = true; } return ok;                // no puede volver a moverse esta fase
};
// ===== 24.14 Firing Deck =====
P.firingDeck = async function (t, p, X) {
  const emb = (t.embarked || []).filter(u => !this.pf(u).shotSel);
  const models = emb.flatMap(U.alive); if (!models.length) return [];
  const picks = await this.ask('firingDeckModels', p, { models, max: X }, () => models.slice(0, X)); const chosen = (picks || []).slice(0, X); const added = [];
  for (const m of chosen) { const ws = (m.weapons || []).filter(w => w.range !== 'Melee' && !(w.abilities || []).some(a => /ONE SHOT/i.test(a))); const w = await this.ask('selectWeapon', p, { model: m, options: ws }, () => ws[0]); if (w) { added.push(w); (t.models[0].weapons ||= []).push(w); t.models[0].tempWeapons = (t.models[0].tempWeapons || []).concat(w); } }
  for (const u of emb) this.tf(u).noShoot = true;                                             // hasta el final del turno no pueden disparar
  return added;
};
// ===== 16 Acciones =====
P.canStartAction = function (u, act) {
  const f = this.tf(u); if (u.location !== 'battlefield') return false;
  if (U.unitHas(u, 'AIRCRAFT') || U.unitHas(u, 'FORTIFICATION')) return false;
  if (u.battleShocked && !u.flags.actionWhileShocked) return false;
  const oc = U.alive(u).map(m => m.prof.OC); if (oc.every(x => x == null || x === 0)) return false;
  if (this.engaged(u) && !U.unitHas(u, 'TITANIC') && !u.flags.actionWhileEngaged) return false;
  if (((f.advanced && !u.flags.actionAfterAdvance) || f.fellBack) && !u.flags.actionAfterMove) return false; if (f.actionStarted || f.noAction) return false;
  if (this.pf(u).noAction && !u.flags.actionAfterShoot) return false;                                                       // tras disparar en la fase (10.04...)
  return true;
};
// 16.01: acciones que la unidad puede iniciar ahora (misión principal y secundarias CLEANSE / PLUNDER); cada opción lleva su `start`
P.availableActions = function (u, p) {
  const out = []; if (this.phase !== 'shooting' || this.active !== p || !this.canStartAction(u, {})) return out;
  const MI = require('./missions'), M = this.mission, S = this.secondaries, what = t => t.type === 'objective' ? 'objetivo ' : t.type === 'area' ? 'área ' : 'unidad enemiga ';
  if (M && M.primary && MI.ACTIONS[M.primary]) for (const t of MI.actionTargets(this, p, u, M.primary)) out.push({ name: `Acción ${MI.ACTIONS[M.primary].name} (${what(t)}${t.id})`, key: 'acción:' + MI.ACTIONS[M.primary].name + ':' + t.id, start: () => MI.startMissionAction(this, p, u, t) });
  if (S && S.cleanseTargets) for (const t of S.cleanseTargets(p, u)) out.push({ name: `Acción CLEANSE (${what(t)}${t.id})`, key: 'acción:CLEANSE:' + t.id, start: () => S.startCleanse(p, u, t) });
  if (S && S.plunderTargets) for (const t of S.plunderTargets(p, u)) out.push({ name: `Acción PLUNDER (${what(t)}${t.id})`, key: 'acción:PLUNDER:' + t.id, start: () => S.startPlunder(p, u, t) });
  return out;
};
P.startAction = async function (u, act, p) {
  if (!this.canStartAction(u, act)) return false;
  const used = (this.actionUses ||= {}); const key = act.name + ':' + p + ':' + this.turn; if (act.limit && (used[key] || 0) >= act.limit) return false;
  used[key] = (used[key] || 0) + 1; const f = this.tf(u); f.actionStarted = act; f.actionMoved = false;  // no puede disparar (salvo TITANIC) ni declarar carga
  if (!U.unitHas(u, 'TITANIC') && !u.flags.shootAfterAction) f.noShootAction = true; f.noCharge = true;
  await this.offerStratagemWindow('action.started', p, { unit: u, active: p });   // "cuando una unidad amiga inicia una acción"
  return true;
};
P.initActions = function () { this.on('unitMoved', async (g, u, type) => { if (['pilein', 'consolidate'].includes(type)) return; const f = g.tf(u); if (f.actionStarted) { f.actionStarted = null; } }); // mover (salvo pile-in/consolidación) impide completarla
  this.on('endOfTurn', async g => { for (const u of g.units) { const a = g.tf(u).actionStarted; if (a && a.completes === 'endOfTurn' && u.location === 'battlefield' && !(u.battleShocked && !u.flags.actionWhileShocked)) await a.effect(g, u);   } }); }; // FAQ: si pasa a estar battle-shocked tras iniciarla, deja de realizarla
// ===== 23.02 AIRCRAFT: al final del turno del oponente, a reservas estratégicas =====
P.initAircraft = function () { this.on('endOfTurn', async (g, p) => { for (const u of g.units) if (U.unitHas(u, 'AIRCRAFT') && u.owner === 1 - p && u.location === 'battlefield') { u.location = 'reserves'; U.alive(u).forEach(m => m.onBattlefield = false); u.repositioned = true; } }); };
// ===== Despliegue / preparación de la batalla =====
// Pasos: Muster Armies (adjuntar líderes) → Declare Battle Formations (reservas, embarcados) → Deploy → Resolve Pre-battle Abilities (Scouts) → Begin the Battle
// Immolator: al inicio de Declare Battle Formations se divide una unidad en dos mitades; una empieza embarcada en este TRANSPORT
// 01.02.06 Splitting Units: (1) los mismos modelos solo pueden dividirse una vez; (2) la fuerza inicial de cada unidad = sus modelos; (3) dos unidades con un nº de modelos lo más igual posible.
// Tras dividir, cada mitad conserva solo los componentes (bodyguard/líder/apoyo) que tengan modelos en ella: así no hereda las palabras clave de un líder que quedó en la otra mitad.
P.fixSplitComponents = function (orig, halves) {
  const comps = orig.components; if (!comps) return;
  for (const x of halves) {
    const mine = comps.map(c => ({ ...c, models: c.models.filter(m => x.models.includes(m)), unit: c.role === 'bodyguard' ? x : c.unit })).filter(c => c.models.length);
    x.components = mine; x.attached = mine.length > 1; x.keywords = [...new Set(mine.flatMap(c => c.keywords))];
  }
};
P.splitUnit = function (u) {
  const al = U.alive(u), k = Math.ceil(al.length / 2), A = al.slice(0, k), B = al.slice(k); const comps = u.components; const o = { ...u }; delete o.id; o.models = B; o.flags = { ...u.flags, splitOnce: true }; o.startingStrength = undefined; o.embarked = undefined; o.embarkedIn = null;
  const nu = U.mkUnit(o); u.models = u.models.filter(m => !B.includes(m)); u.startingStrength = u.models.length; u.flags.splitOnce = true; this.units.push(nu); this.fixSplitComponents({ components: comps }, [u, nu]); return nu;
};
P.immolatorSplit = async function (decl) {
  // Ynnari Venom (Updates Aeldari 14-10): al inicio de Declare Battle Formations, dividir una unidad YNNARI KABALITE WARRIORS / YNNARI WYCHES que no haya sido dividida
  for (const t of this.units.filter(x => x.location === 'setup' && /^YNNARI VENOM$/i.test(x.name))) {
    const cands = this.units.filter(x => x.owner === t.owner && x.location === 'setup' && x !== t && /^YNNARI (KABALITE WARRIORS|WYCHES)$/i.test(x.name) && !x.flags.split && !x.flags.splitOnce && U.alive(x).length >= 2); if (!cands.length) continue;
    const c = await this.ask('selectFriendlyUnit', t.owner, { units: cands, reason: 'Ynnari Venom: dividir unidad' }, () => null); if (!c || !cands.includes(c)) continue;
    const nu = this.splitUnit(c); c.flags.split = nu.flags.split = true; await this.notify(`${c.name} se divide en dos unidades (${U.alive(c).length} y ${U.alive(nu).length} modelos); una empieza embarcada en ${t.name}.`, t.owner);
    require('./unitabil').install(this, [nu]); (decl.embark ||= []).push([c.id, t.id]);
  }
  const NM = /^(BATTLE SISTERS SQUAD|DOMINION SQUAD|SISTERS NOVITIATE SQUAD)$/i;
  for (const t of this.units.filter(x => x.location === 'setup' && ((x.sheet && x.sheet.equipped) || '').includes('At the start of the Declare Battle Formations step, you can select one BATTLE SISTERS SQUAD'))) {
    const cands = this.units.filter(x => x.owner === t.owner && x.location === 'setup' && x !== t && NM.test(x.name) && !x.flags.splitOnce && U.alive(x).length >= 2); if (!cands.length) continue;
    const c = await this.ask('selectFriendlyUnit', t.owner, { units: cands, reason: 'Immolator: dividir unidad' }, () => null); if (!c || !cands.includes(c)) continue;
    const nu = this.splitUnit(c); await this.notify(`${c.name} se divide en dos unidades (${U.alive(c).length} y ${U.alive(nu).length} modelos); una empieza embarcada en ${t.name}.`, t.owner);
    if (((c.sheet && c.sheet.rules && c.sheet.rules.abilities) || []).some(a => /^cherub/i.test(a.name) || /cherub token/i.test(a.text || ''))) { const keep = await this.ask('selectFriendlyUnit', t.owner, { units: [c, nu], reason: 'Cherub: ¿qué mitad conserva la habilidad?' }, () => c); (keep === nu ? c : nu).flags.noCherub = true; }
    require('./unitabil').install(this, [nu]); (decl.embark ||= []).push([c.id, t.id]);
  }
};
P.splitUnitBy = function (u, pred) {   // reparte los modelos según pred: los que cumplen pasan a una unidad nueva
  const B = U.alive(u).filter(pred); const comps = u.components; const o = { ...u }; delete o.id; o.models = B; o.flags = { ...u.flags, splitOnce: true }; o.startingStrength = undefined; o.embarked = undefined; o.embarkedIn = null;
  const nu = U.mkUnit(o); u.models = u.models.filter(m => !B.includes(m)); u.startingStrength = u.models.length; u.flags.splitOnce = true; this.units.push(nu); this.fixSplitComponents({ components: comps }, [u, nu]); return nu;
};
P.letLooseTheWolves = async function () {   // Wolf Guard Headtakers: al inicio de Declare Battle Formations, dividir Headtakers / Hunting Wolves
  for (const c of this.units.filter(x => x.location === 'setup' && ((x.sheet && x.sheet.rules && x.sheet.rules.abilities) || []).some(a => /^let loose the wolves$/i.test(String(a.name).trim())))) {
    if (c.flags.splitOnce) continue; const isW = m => /hunting wolves/i.test(String(m.compName || m.label || m.name || '')); const al = U.alive(c); if (!al.some(isW) || al.every(isW)) continue;
    const yes = await this.ask('useUnitAbility', c.owner, { unit: c, ability: 'Let Loose The Wolves', text: 'Dividir la unidad en dos: una con los Wolf Guard Headtakers y los modelos de líder/apoyo, y otra con los Hunting Wolves' }, () => false); if (!yes) continue;
    const nu = this.splitUnitBy(c, isW); await this.notify(`Let Loose The Wolves: ${c.name} se divide en dos unidades (${U.alive(c).length} Headtakers y ${U.alive(nu).length} Hunting Wolves).`, c.owner); require('./unitabil').install(this, [nu]);
  }
};
P.combatSquadsSplit = async function () {
  for (const c of this.units.filter(x => x.location === 'setup' && x.flags && x.flags.combatSquads && !x.flags.splitOnce && U.alive(x).length === 10 && !x.embarkedIn)) {
    const yes = await this.ask('useUnitAbility', c.owner, { unit: c, ability: 'Combat Squads', text: 'Dividir la unidad en dos unidades de cinco modelos antes de desplegar' }, () => false); if (!yes) continue;
    const nu = this.splitUnit(c); nu.flags.combatSquads = false; c.flags.combatSquads = false; await this.notify(`Combat Squads: ${c.name} se divide en dos unidades de cinco modelos.`, c.owner); require('./unitabil').install(this, [nu]);
  }
};
P.equalSplit = async function () {   // Old Greymanes (Grey Hunters): dividir en dos unidades con un número de modelos lo más igual posible
  for (const c of this.units.filter(x => x.location === 'setup' && x.flags && x.flags.equalSplit && !x.flags.splitOnce && U.alive(x).length >= 2 && !x.embarkedIn && !x.merged)) {
    const yes = await this.ask('useUnitAbility', c.owner, { unit: c, ability: 'Old Greymanes', text: 'Dividir la unidad en dos unidades con un número de modelos lo más igual posible' }, () => false); if (!yes) continue;
    const nu = this.splitUnit(c); nu.flags.equalSplit = false; c.flags.equalSplit = false; await this.notify(`Old Greymanes: ${c.name} se divide en dos unidades (${U.alive(c).length} y ${U.alive(nu).length} modelos).`, c.owner); require('./unitabil').install(this, [nu]);
  }
};
P.taktikalSplit = async function () {   // Kommandos · Taktikal Know-wotz: dividir 10 modelos en dos unidades de 5; una con Bomb Squig y otra con Found 'Em!
  for (const c of this.units.filter(x => x.location === 'setup' && x.flags && x.flags.taktikalSplit && !x.flags.splitOnce && U.alive(x).length === 10 && !x.embarkedIn && !x.merged)) {
    const yes = await this.ask('useUnitAbility', c.owner, { unit: c, ability: 'Taktikal Know-wotz', text: 'Dividir la unidad en dos unidades de 5 modelos: una tendrá Bomb Squig y la otra Found \u2019Em!' }, () => false); if (!yes) continue;
    const opts = ['La unidad original tendrá Bomb Squig (la nueva Found \u2019Em!)', 'La unidad original tendrá Found \u2019Em! (la nueva Bomb Squig)'];
    const pick = await this.ask('chooseAbilityOption', c.owner, { unit: c, ability: 'Taktikal Know-wotz', options: opts }, () => 0); const k = typeof pick === 'number' ? pick : Math.max(0, opts.indexOf(pick));
    const nu = this.splitUnit(c); c.flags.taktikalSplit = false; nu.flags.taktikalSplit = false;
    if (k === 0) { c.flags.noFoundEm = true; nu.flags.noBombSquig = true; } else { c.flags.noBombSquig = true; nu.flags.noFoundEm = true; }
    await this.notify(`Taktikal Know-wotz: ${c.name} se divide en dos unidades de cinco modelos; ${k === 0 ? 'la original tiene Bomb Squig y la nueva Found \u2019Em!' : 'la original tiene Found \u2019Em! y la nueva Bomb Squig'}.`, c.owner); require('./unitabil').install(this, [nu]);
  }
};
// 19.01 / 24.22 / 24.34: antes de la batalla cada unidad líder/apoyo elige una unidad guardia que pueda liderar (máx. un líder y un apoyo por guardia); el apoyo debe adjuntarse.
P.chooseAttachments = async function (decl, order) {
  decl.attach ||= [];
  if (this.scenario && this.scenario.boarding) return;   // Boarding Actions: los Leaders no se unen a unidades Bodyguard; siguen como unidad independiente toda la batalla
  for (const p of order) {
    const mine = () => this.units.filter(u => u.owner === p && u.location === 'setup' && U.alive(u).length && !u.merged);
    const roleOf = u => (u.sheet && /SUPPORT/i.test(u.sheet.role || '')) ? 'support' : (u.sheet && /LEADER/i.test(u.sheet.role || '')) ? 'leader' : null;
    const taken = (b, r) => decl.attach.some(([, bid, rr]) => bid === b.id && rr === r);
    for (const l of mine().filter(roleOf)) {
      if (decl.attach.some(([lid]) => lid === l.id)) continue; const r = roleOf(l), leads = ((l.sheet && l.sheet.leads) || []).map(x => String(x).toUpperCase());
      const cands = mine().filter(b => b !== l && !roleOf(b) && leads.includes(String((b.sheet && b.sheet.name) || b.name).toUpperCase()) && !taken(b, r));
      if (!cands.length) continue;
      const c = await this.ask('attachLeader', p, { unit: l, options: cands, role: r, mandatory: r === 'support' }, () => cands[0]);
      if (c && cands.includes(c)) decl.attach.push([l.id, c.id, r]);
    }
  }
};
P.declareFormations = async function (decl) {
  await this.combatSquadsSplit();
  await this.equalSplit();
  await this.taktikalSplit();
  await this.letLooseTheWolves();
  await this.trigger('declareFormations', decl);
  await this.immolatorSplit(decl);
  for (const [lid, bid, role] of decl.attach || []) { const l = this.units.find(u => u.id === lid), b = this.units.find(u => u.id === bid); if (l && b) this.attachUnits(b, l, role || 'leader'); }
  { const BS = require('./muster').BATTLE_SIZES[String(this.battleSize || '').toUpperCase()]; if (BS && decl.reserves && decl.reserves.length) {   // 20.01: puntos combinados en reservas ≤ 50 % del límite (incluye los embarcados en TRANSPORTES que van a reservas)
    const cap = BS.points * 0.5, byOwner = {}, keep = []; for (const id of decl.reserves) { const u = this.units.find(x => x.id === id); if (!u) continue; const pass = (decl.embark || []).filter(e => e[1] === id).map(e => this.units.find(x => x.id === e[0])).filter(Boolean); const pts = (u.points || 0) + pass.reduce((a, x) => a + (x.points || 0), 0);
      byOwner[u.owner] = byOwner[u.owner] || 0; if (byOwner[u.owner] + pts > cap && !U.unitHas(u, 'AIRCRAFT')) { await this.notify(`${u.name} no puede ir a reservas: se superaría el 50 % de puntos (${cap}) del Apéndice 20.01.`, u.owner); continue; } byOwner[u.owner] += pts; keep.push(id); }
    decl.reserves = keep; } }
  if (this.scenario && this.scenario.boarding) { const per = [0, 1].map(pp => this.units.filter(x => x.owner === pp && x.location !== 'gone' && U.alive(x).length).length), cnt = [0, 0]; decl.reserves = (decl.reserves || []).filter(id => { const x = this.units.find(y => y.id === id); if (!x) return false; const ds = U.alive(x).every(mm => U.modelKw(mm).includes('DEEP STRIKE') || (mm.mods && mm.mods.deepStrike)); if (!ds || cnt[x.owner] + 1 > Math.floor(per[x.owner] / 2)) return false; cnt[x.owner]++; return true; }); }   // Boarding Actions: solo unidades Deep Strike y como mucho la mitad del ejército
  for (const id of decl.reserves || []) { const u = this.units.find(x => x.id === id); if (u && !U.unitHas(u, 'FORTIFICATION')) { u.location = 'reserves'; U.alive(u).forEach(m => m.onBattlefield = false); } }   // 20.01
  for (const u of this.units) if (u.location === 'setup' && ((u.sheet && u.sheet.rules && u.sheet.rules.abilities) || []).some(a => /^(?:this model must start the battle in reserves, but neither it nor any units embarked within it are counted|(?:[•\-]\s*)?this unit must start the battle in strategic reserves\.)/i.test(String(a.text || '').replace(/\s+/g, ' ').trim()))) { u.location = 'reserves'; U.alive(u).forEach(m => m.onBattlefield = false); u.flags.ingressRound1 = true; u.flags.termiteAssault = true; u.flags.reserveExempt = true; }   // Termite Assault
  for (const u of this.units) if (u.location === 'setup' && ((u.sheet && u.sheet.rules && u.sheet.rules.abilities) || []).some(a => /^this model must start the battle in reserves, but it is not counted towards any limits placed on the maximum number of reserves units you can start the battle with\./i.test(String(a.text || '').replace(/\s+/g, ' ').trim()))) { u.location = 'reserves'; U.alive(u).forEach(m => m.onBattlefield = false); u.flags.ingressRound1 = true; u.flags.reserveExempt = true; }   // Deathstorm Assault
  for (const u of this.units) if (u.location === 'setup' && ((u.sheet && u.sheet.rules && u.sheet.rules.abilities) || []).some(a => /^this unit must start the battle in strategic reserves\.\s*in your first movement phase, this unit can make an ingress move\./i.test(String(a.text || '').replace(/\s+/g, ' ').trim()))) { u.location = 'reserves'; U.alive(u).forEach(m => m.onBattlefield = false); u.flags.ingressRound1 = true; u.flags.dropPod = true; }   // Drop Pod Assault
  for (const [uid, tid] of decl.embark || []) { const u = this.units.find(x => x.id === uid), t = this.units.find(x => x.id === tid); if (u && t && (t.capacity && (() => { const c = t.capacity, sl = x => c.slots ? c.slots(x) : U.alive(x).length; const bg = (u.components || []).find(z => z.role === 'bodyguard'); const okAllow = !c.allow || c.allow(u) || (bg && (u.components || []).some(z => z.role !== 'bodyguard' && z.unit && ((z.unit.sheet && z.unit.sheet.rules && z.unit.sheet.rules.abilities) || []).some(a => /while this model is leading a unit, it can embark within any transport/i.test(String(a.text || '')))) && c.allow({ ...u, keywords: bg.keywords, name: bg.name })); return okAllow && (!c.extra || c.extra(t.embarked || [], u)) && (t.embarked || []).reduce((s, x) => s + sl(x), 0) + sl(u) <= c.n; })())) { u.location = 'embarked'; u.embarkedIn = t; (t.embarked ||= []).push(u); U.alive(u).forEach(m => m.onBattlefield = false); } }
  for (const u of this.units) if (U.unitHas(u, 'DEDICATED TRANSPORT') && u.location !== 'gone' && U.alive(u).length && !(u.embarked && u.embarked.length)) { U.alive(u).forEach(m => { m.destroyed = true; m.silent = true; m.onBattlefield = false; }); u.location = 'gone'; await this.notify(`${u.name}: TRANSPORTE DEDICADO sin unidad embarcada; se destruye (sin disparar reglas de destrucción).`, u.owner); }   // 18.01
  for (const u of this.units) if (U.unitHas(u, 'AIRCRAFT') && u.location !== 'gone') { u.location = 'reserves'; U.alive(u).forEach(m => m.onBattlefield = false); }               // 23.01
  // 20.01: máx. 50% de puntos en reservas estratégicas
  for (const pl of [0, 1]) { const lim = (this.pointsLimit?.[pl] || Infinity) * 0.5; const pts = this.units.filter(u => u.owner === pl && (u.location === 'reserves' || (u.embarkedIn && u.embarkedIn.location === 'reserves')) && !u.flags.reserveExempt && !(u.embarkedIn && u.embarkedIn.flags.reserveExempt)).reduce((s, u) => s + (u.points || 0), 0); if (pts > lim) throw new Error(`J${pl + 1}: las reservas estratégicas superan el 50% del límite de puntos`); }
};
// Paso 8 "Deploy Armies": por turnos, de una en una, totalmente dentro de la zona de despliegue, empieza el Defensor;
// una unidad TITANIC hace saltar el siguiente turno propio; al acabar, el rival coloca las que le queden. Candidatas: location === 'setup'.
P.ddThr = function (m) { let t = (m.unit && m.unit.flags && m.unit.flags.ddThreshold) || 6; { const df = m.unit && m.unit.flags && m.unit.flags.ddThresholdFn; if (df) { const v = df(m); if (v) t = Math.min(t, v); } } const k = m.killedByAtk; if (k && k.indirectWeapon && k.attackerUnit && k.attackerUnit.flags && k.attackerUnit.flags.ddIndirect5) t = Math.min(t, 5); if (k && k.attackerUnit && k.attackerUnit.flags && k.attackerUnit.flags.ddLanced && /twin scorpion pulsar/i.test(String(k.wName || ''))) t = Math.min(t, 4); if (k && k.attackerUnit && k.attackerUnit.flags && k.attackerUnit.flags.ddQuake && /quake cannon/i.test(String(k.wName || ''))) t = Math.min(t, 3); if (k && k.attackerUnit && k.attackerUnit.flags && k.attackerUnit.flags.ddLifta && /lifta-droppa/i.test(String(k.wName || '')) && this.phase === 'shooting' && m.unit && (U.unitKeywords(m.unit).has('MONSTER') || U.unitKeywords(m.unit).has('VEHICLE'))) t = Math.min(t, 3); return t; };   // Armour Obliteration   // Devastating Refrain
P.deployArmies = async function (defender) {
  const left = p => this.units.filter(u => u.owner === p && u.location === 'setup' && U.alive(u).length), skip = [0, 0]; let p = defender;
  while (left(0).length || left(1).length) {
    // BA Insidious Ambushers / Auspex Ghosts: el oponente despliega todo su ejército antes de que el jugador con la regla despliegue nada (si ambos la tienen, despliegan con normalidad)
    if (this.scenario && this.scenario.boarding) { if (!this._baLast) { const BD = require('./boarding_det'); this._baLast = [0, 1].map(q => (BD.detsOf(this, q).some(d => ['Army Rule', 'Detachment Rule'].some(sec => /^(Insidious Ambushers|Auspex Ghosts)$/i.test(String((d.sections[sec] || [])[0] || '').trim()))) || this.units.some(x => x.owner === q && x.enhancement && /^lathimon[’']s flock$/i.test(String(x.enhancement.name || '').trim()) && U.alive(x).some(mm => U.modelKw(mm).includes('VOIDFARERS'))))); }   // Lathimon's Flock (VOIDFARERS): el rival despliega todo su ejército antes
      if (this._baLast[0] !== this._baLast[1]) { const last = this._baLast[0] ? 0 : 1; if (left(1 - last).length) p = 1 - last; } }
    if (!left(p).length) { p = 1 - p; continue; }
    if (skip[p] > 0 && left(1 - p).length) { skip[p]--; p = 1 - p; continue; }
    const opts = left(p), u0 = opts.length === 1 ? opts[0] : await this.ask('selectUnitToDeploy', p, { units: opts }, () => opts[0]); const u = opts.includes(u0) ? u0 : opts[0];
    let placed = false; const baFull = this.scenario.boarding && this.entryZones && this.entryZones(p).length && !this.ezFree(p, u).length;
    for (let t = 0; t < 8 && !placed && !baFull; t++) {
      const plan = await this.ask('setUpUnit', p, { unit: u, kind: 'deploy' }, () => null); if (!plan) break;
      const baEZ = this.scenario.boarding && this.entryZones && this.entryZones(p).length;
      const r = this.validateSetUp(u, plan, { each: baEZ ? null : (m => (this.inOwnZone ? this.inOwnZone(m, p) : true) ? null : 'Debe estar totalmente dentro de tu zona de despliegue'), ez: baEZ, deploy: true });
      if (r.ok) { u.location = 'battlefield'; placed = true; if (this.ezCommit) this.ezCommit(u); } else { if ((typeof process !== "undefined" ? process.env : {}).NETDBG) console.log('INVALID', r.errors, JSON.stringify(plan).slice(0,200)); await this.notify('Despliegue no válido: ' + r.errors.join('; '), p); }
    }
    if (!placed) { u.location = 'reserves'; U.alive(u).forEach(m => m.onBattlefield = false); await this.notify(`${u.name} no pudo desplegarse y queda en reservas.`, p); }
    else if (U.unitHas(u, 'TITANIC')) skip[p] = 1;
    p = 1 - p;
  }
};
// Pasos 8-11 del EC: despliegue, redespliegue (alternan, empieza el Atacante), primer turno (roll-off; gana quien lo obtiene) y reglas previas (alternan, empieza quien jugará primero)
P.setupBattle = async function (attacker = 0) {
  const defender = 1 - attacker; if (this.scenario && this.scenario.boarding && this.boardingStart) { await require('./boarding_det').joinLoyal(this); this.boardingStart(); }
  if (this.scenario && this.scenario.baMission) await require('./boarding_missions').assign(this, attacker);
  const decl = { attach: [], reserves: [], embark: [] };                                    // 7: cada jugador anota en secreto y luego se revelan
  for (const p of [attacker, defender]) {   // Master Of The Fleet (Uriel Ventris): durante Declare Battle Formations, una unidad PHOBOS/GRAVIS/TACTICUS ADEPTUS ASTARTES INFANTRY gana Deep Strike (antes de anotar las reservas)
    const has = x => ((x.sheet && x.sheet.rules && x.sheet.rules.abilities) || []).some(a => /^during the declare battle formations step, if your army includes this model, select one phobos, gravis or tacticus adeptus astartes infantry unit from your army\. that unit gains the \[ ?deep strike ?\] ability\.?$/i.test(String(a.text || '').replace(/\s+/g, ' ').trim()));
    if (!this.units.some(x => x.owner === p && (has(x) || (x.components || []).some(c => c.unit && c.unit !== x && has(c.unit))))) continue;
    const cands = this.units.filter(x => x.owner === p && U.alive(x).length && U.unitKeywords(x).has('ADEPTUS ASTARTES') && U.unitKeywords(x).has('INFANTRY') && ['PHOBOS', 'GRAVIS', 'TACTICUS'].some(k => U.unitKeywords(x).has(k))); if (!cands.length) continue;
    const c = await this.ask('selectFriendlyUnit', p, { units: cands, reason: 'Master Of The Fleet: la unidad elegida gana Deep Strike' }, () => cands[0]); const t = cands.includes(c) ? c : cands[0];
    for (const mm of t.models) { mm.mods = mm.mods || {}; mm.mods.deepStrike = true; } t.flags.deepStrikeGained = 'Master Of The Fleet';
    await this.notify(`Master Of The Fleet: ${t.name} gana la habilidad Deep Strike.`, p); }
  for (const p of [attacker, defender]) { const mine = this.units.filter(u => u.owner === p && u.location === 'setup'); const d = await this.ask('declareFormations', p, { units: mine }, () => null); if (d) { decl.reserves.push(...(d.reserves || [])); decl.embark.push(...(d.embark || [])); } }
  await this.chooseAttachments(decl, [attacker, defender]);
  await this.declareFormations(decl);
  for (const p of [attacker, defender]) {   // Backroom Deals: "durante Declare Battle Formations, elige una de esas unidades; mientras lidere una unidad, sus modelos tienen Infiltrators"
    const has = x => ((x.sheet && x.sheet.rules && x.sheet.rules.abilities) || []).some(a => /^if your army contains one or more units with this ability, during the declare battle formations step, select one of those units\. while the selected unit is leading a unit, models in that unit have the infiltrators ability/i.test(String(a.text || '').replace(/\s+/g, ' ').trim()));
    const cands = []; for (const u of this.units.filter(x => x.owner === p)) { if (has(u)) cands.push({ lead: u, host: u }); for (const c of u.components || []) if (c.role !== 'bodyguard' && c.unit && has(c.unit)) cands.push({ lead: c.unit, host: u }); }
    if (!cands.length) continue;
    let ch = cands[0]; if (cands.length > 1) { const names = cands.map(c => c.lead.name); const i = await this.ask('chooseAbilityOption', p, { unit: cands[0].host, ability: 'Backroom Deals', options: names }, () => 0); ch = cands[typeof i === 'number' ? i : Math.max(0, names.indexOf(i))] || cands[0]; }
    if (ch.host !== ch.lead) { const E = require('./effects'); const eff = { stratagem: 'Backroom Deals', player: p, target: ch.host, round: 0, turn: 0, phase: 'any', ops: [{ k: 'unit.abil', abil: 'INFILTRATORS' }], duration: 'battle', undo: [], source: 'datasheet' }; (this.activeEffects ||= []).push(eff); E.applyOps(this, eff); await this.notify(`Backroom Deals: ${ch.host.name} (liderada por ${ch.lead.name}) tiene Infiltrators.`, p); }
  }
  await this.deployArmies(defender);                                                      // 8
  await this.trigger('redeploy', attacker); await this.trigger('redeploy', defender);     // 9: cada jugador resuelve sus reglas de redespliegue
  const baFirst = this.scenario && this.scenario.baMission ? require('./boarding_missions').firstTurn(this, attacker) : null;   // misiones asimétricas: el primer turno lo fija la misión
  if (baFirst != null) { this.first = baFirst; this.active = baFirst; await this.notify(`Primer turno fijado por la misión: J${baFirst + 1}.`); } else {
  let a, b; do { a = this.dice.d6(); b = this.dice.d6(); await this.notify(`Tirada para el primer turno: J${attacker + 1} ${a} · J${defender + 1} ${b}`); } while (a === b);   // 10
  this.first = a > b ? attacker : defender; this.active = this.first; }
  for (const p of [this.first, 1 - this.first]) { await this.resolvePreBattle(p); await this.trigger('preBattle', p); }   // 11
};
// 24.20 Infiltrators: >8" de la zona de despliegue enemiga y de todas las unidades enemigas
P.infiltratorOk = function (u, p) {
  if (!U.alive(u).every(m => m.mods.infiltrators)) return false; const z = (this.scenario.deployment || [])[1 - p];
  return U.alive(u).every(m => !(z && T.pip([m.x, m.y], z)) && !this.enemies(p).some(e => U.alive(e).some(o => G.hdist(m, o) <= 8)));
};
// 24.31/24.32 Scouts X"
P.resolvePreBattle = async function (p) {
  if (this.scenario && this.scenario.boarding) return;   // Boarding Actions (Scouts Ability): todas las unidades pierden Scouts y no pueden ganarlo
  for (const u of this.units.filter(x => x.owner === p && U.alive(x).length && U.alive(x).every(m => m.mods.scouts || m.scouts))) {
    const X = Math.min(...U.alive(u).map(m => m.mods.scouts ?? m.scouts));                       // 24.02: el menor número no compartido por todos
    const zone = (this.scenario.deployment || [])[p];
    if (u.location === 'reserves') { const ok = await this.ask('scoutSetUp', p, { unit: u, zone }, () => false); /* colocar wholly en zona de despliegue */ if (ok && ok.models) { const r = this.validateSetUp(u, ok, { each: m => zone && !T.pip([m.x, m.y], zone) ? 'Debe quedar totalmente dentro de tu zona de despliegue' : null }); if (r.ok) { u.location = 'battlefield'; } } }
    else if (u.location === 'battlefield' && zone && U.alive(u).every(m => T.pip([m.x, m.y], zone))) {
      const enemies = this.enemies(p), all = this.units.filter(x => x.location === 'battlefield');
      const spec = { maxFor: () => X, passMVEnemies: true, after: () => enemies.some(e => this.unitDist(u, e) <= 8) ? 'Debe quedar a más de 8" de todos los enemigos' : null };
      await this.runMove(u, p, 'scout', spec, { X });
    }
  }
};
// ===== Normalización v1.1 de estratagemas de codex (Universal Rules Updates) =====
// - "can only be selected as the target of a ranged attack if within 12"" -> 18"
// - "add a new unit identical to destroyed unit" -> RESTRICTIONS: once per battle
// - "0CP" sin nombre -> reduce 1CP el coste (ver strat.cost opts.reduce)
P.normalizeStratagem = function (s) {
  const fix = t => (t || '').replace(/(can only be selected as the target of a ranged attack if the attacking model is within|cannot be targeted by ranged attacks unless the attacking model is within) 12"/gi, '$1 18"');
  s.text = fix(s.text); if (/new unit to your army that is identical to your destroyed unit/i.test(s.text || '')) { s.oncePerBattle = true; s.restrictions = (s.restrictions || '') + ' You can only use this stratagem once per battle.'; }
  s.rangeTargetLimit = /18"/.test(s.text || '') ? 18 : s.rangeTargetLimit; return s;
};
// Hooks por defecto (se llama al construir)
const baseCtor = Game.prototype.constructor;
P.initDefaults = function () { if (this.scenario.boarding && this.boardingInstall) this.boardingInstall(); this.initReserves(); this.initActions(); this.initAircraft(); };
P.ddResolve = async function (m, dd) {
      if (dd !== undefined && dd !== null) { const r = (m.mods.ddAuto || (m.unit && m.unit.flags && m.unit.flags.ddSix)) ? 6 : (m.ddPre != null ? m.ddPre : this.dice.d6()); if (r >= this.ddThr(m)) {
        await this.notify(`${m.unit.name}: DEADLY DEMISE.`, m.unit.owner);
        const near = this.units.filter(x => x.location === 'battlefield' && U.alive(x).some(o => o !== m && G.hdist(m, o) <= 6) || (x === m.unit && false));
        for (const x of near) { const n = this.dice.expr(dd); const done = await A.mortalWoundsA(this.ctx(), x, n);
          if (m.mods.ddAfflict && done > 0 && x.owner !== m.unit.owner) { const pa = m.mods.ddAfflict.player, st = this.players[pa] && this.players[pa].nurgle;   // Putrid Detonation
            if (st) { const set = (st._ddAff ||= new Set()); if (!set.size) { const ent = { pred: t => set.has(t) }; st.extra.push(ent); const t0 = this.turn; const off = async g => { if (g.active === pa && g.turn > t0) { st.extra = st.extra.filter(z => z !== ent); set.clear(); st.refresh && st.refresh(); } }; this.on('startOfTurn', off); }
              set.add(x); st.refresh && st.refresh(); await this.notify(`${m.mods.ddAfflict.stratagem}: ${x.name} sufre heridas mortales y está Afflicted hasta el inicio de tu próximo turno.`, pa); } } } } }
};
module.exports = {};

// Modelos conservados en el campo (efecto "do not remove that model"): se retiran cuando su unidad ha luchado o al final de la fase
P.resolveDeferredDD = async function () { const w = (this._ddWait || []).filter(x => !x.m.lingering); this._ddWait = (this._ddWait || []).filter(x => x.m.lingering); for (const x of w) await this.ddResolve(x.m, x.dd); };
P.clearLingering = function () { for (const u of this.units) for (const m of u.models) if (m.lingering) { m.lingering = false; m.onBattlefield = false; } };
