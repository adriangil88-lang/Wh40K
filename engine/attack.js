'use strict';
const U = require('./unit');
// Cambiar el Daño a 0 (Resilient Organism / Stealth Drones / Surgeon Acolyte): dz = { used } una vez por batalla; { left } usos por batalla; { perTurn, lastTurn } una vez por turno; { ok() } condición
const dzOk = (dz, ctx) => !!dz && (dz.left != null ? dz.left > 0 : !dz.used) && !(dz.perTurn && ctx.game && dz.lastTurn === ctx.game.turn) && (!dz.ok || dz.ok());
const dzUse = (dz, ctx) => { if (dz.left != null) dz.left--; else dz.used = true; if (dz.perTurn && ctx.game) dz.lastTurn = ctx.game.turn; };
// 05 Secuencia de ataque + 06.02 heridas mortales + 06.03 peligro.
// ctx: {dice, ask(kind, player, payload, def) -> Promise, notify(msg) -> Promise (popup OK), log}
// Toda decisión del jugador pasa por ctx.ask (popup en humano / autoaprendizaje en IA).
const woundNeeded = (S, T) => S >= 2 * T ? 2 : S > T ? 3 : S === T ? 4 : S * 2 <= T ? 6 : 5; // verificado en págs. 18-19

// Un "ataque" = {S,AP,D,skill (BS/WS número N+ o null=automático), abilities, mods}
// 05.01 Hit roll
function hitRoll(roll, skill, mod = 0, crit = 6, autoHit = false) {
  if (autoHit) return { result: 'hit', roll, auto: true };
  if (roll === 1) return { result: 'fail' };
  if (roll >= crit) return { result: 'crit' };
  const m = Math.max(-1, Math.min(1, mod)); // modificadores a impactos acumulables limitados a ±1 (filosofía 10ª; el libro remite a la app)
  return { result: (roll + m) >= skill ? 'hit' : 'fail' };
}
function woundRoll(roll, S, T, mod = 0, critW = 6) {
  if (roll === 1) return { result: 'fail' };
  if (critW === -1) { const m0 = Math.max(-1, Math.min(1, mod)); return (roll + m0) >= woundNeeded(S, T) ? { result: 'crit' } : { result: 'fail' }; }   // Shieldbreaker: toda tirada de herir exitosa es Critical Wound
  if (roll >= critW) return { result: 'crit' };
  const m = Math.max(-1, Math.min(1, mod));
  return { result: (roll + m) >= woundNeeded(S, T) ? 'wound' : 'fail' };
}
// 05.03 grupos: uno por CHARACTER; el resto agrupados por W,Sv,InSv
function makeGroups(u) {
  const a = U.alive(u), groups = [];
  for (const m of a.filter(U.isChar)) groups.push({ char: true, models: [m] });
  const rest = a.filter(m => !U.isChar(m)), map = new Map();
  for (const m of rest) { const k = m.prof.W + '|' + m.prof.Sv + '|' + m.prof.InSv; if (!map.has(k)) { const g = { char: false, models: [] }; map.set(k, g); groups.push(g); } map.get(k).models.push(m); }
  return groups;
}
const hurt = g => g.models.some(m => !m.destroyed && m.wounds < m.prof.W);
function validOrder(order) {
  // reglas: no-CHARACTER herido primero; ningún CHARACTER antes de un no-CHARACTER; CHARACTER heridos antes que ilesos
  const nc = order.filter(g => !g.char), ch = order.filter(g => g.char);
  const firstHurtNC = nc.filter(hurt);
  if (firstHurtNC.length && order[0] !== firstHurtNC[0] && !firstHurtNC.includes(order[0])) return false;
  if (order.some((g, i) => g.char && order.slice(i + 1).some(x => !x.char))) return false;
  const lastHurtCh = ch.map((g, i) => hurt(g) ? i : -1).filter(i => i >= 0), firstClean = ch.findIndex(g => !hurt(g));
  if (firstClean >= 0 && lastHurtCh.some(i => i > firstClean)) return false;
  return true;
}
function defaultOrder(groups) {
  const nc = groups.filter(g => !g.char).sort((a, b) => (hurt(b) - hurt(a))), ch = groups.filter(g => g.char).sort((a, b) => hurt(b) - hurt(a));
  return [...nc, ...ch];
}
async function sixChanger(ctx, kind, owner, cands) {   // "change the result of that roll to an unmodified 6" (Altered Reality, Hero Of Lion's Gate…): game.sixChangers = [{id, owner, unit, per:'round'|'battle', kinds, models()}]
  const g = ctx.game; if (!g || !g.sixChangers || !cands.length) return null;
  for (const ch of g.sixChangers) { if (ch.owner !== owner || !ch.kinds.includes(kind) || !U.alive(ch.unit).length || (ch.pool && ch.pool.n <= 0)) continue; const key = 'six:' + ch.id + (ch.per === 'round' ? ':' + g.round : ch.per === 'turn' ? ':' + g.turn : ''); if (ch.opb ? !g.opbAvail(ch.opb.key) : (ch.per !== 'none' && (g._abilUsed || new Set()).has(key))) continue; if (ch.yp && !(((g.players[owner].res || {}).YP || 0) >= ch.yp)) continue;
    const ms = ch.models(); const c = cands.find(x => x.model && ms.includes(x.model) && !x.model.destroyed); if (!c) continue;
    if (!(await ctx.ask('changeRollSix', owner, { kind, roll: c.roll, unit: ch.unit }, () => true))) continue; if (ch.pool) ch.pool.n--; if (ch.opb) await g.opbUse(ch.opb); else if (ch.per !== 'none') (g._abilUsed ||= new Set()).add(key); if (ch.yp) g.players[owner].res.YP -= ch.yp;
    if (g.notify) await g.notify(`${ch.name}: cambia una tirada de ${kind === 'hit' ? 'impactar' : kind === 'wound' ? 'herir' : 'salvación'} (${c.roll}) a un 6 sin modificar.`, owner); return c.i; }
  return null; }
function destroyModel(ctx, m, byAttack) { m.destroyed = true; if (ctx.game) m.killedAt = ctx.game.turn + ':' + ctx.game.phase; m.killedByAtk = byAttack ? (ctx.lastAtk || null) : null; const e = { m, byAttack: !!byAttack }; (ctx.destroyedNow ||= []).push(e); if (byAttack && ctx.game && ctx.game.shootDestroyed) ctx.game.shootDestroyed.push(e); }
// Selección de modelo para daño: debe ser uno con heridas perdidas si es posible (05.04.1)
function pickModel(g, choose) {
  const live = g.models.filter(m => !m.destroyed); const hurtM = live.filter(m => m.wounds < m.prof.W);
  const pool = hurtM.length ? hurtM : live; return choose ? choose(pool) : pool[0];
}
// 06.02 heridas mortales (una a una)
function mortalWounds(ctx, unit, n, psy = false) {
  let done = 0;
  if (n > 0 && unit && unit.flags && unit.flags.watcherInDark) unit.flags.watcherInDark(ctx);   // Azrael · Watcher in the Dark: al sufrir una herida mortal invoca al Vigía (FNP 4+ contra heridas mortales)
  for (let i = 0; i < n; i++) {
    const a = U.alive(unit); if (!a.length) break;
    const nonc = a.filter(m => !U.isChar(m)); let pool;
    const hurtNC = nonc.filter(m => m.wounds < m.prof.W);
    if (hurtNC.length) pool = hurtNC; else if (nonc.length) pool = nonc;
    else { const hc = a.filter(m => m.wounds < m.prof.W); pool = hc.length ? hc : a; }
    const m = pool[0]; loseWounds(ctx, m, 1, false, true, false, psy); done++;
  }
  return done;
}
// 06.02 con elección del jugador: «the player controlling the unit chooses» entre modelos no equivalentes del mismo nivel (asíncrona; si todos son equivalentes no se pregunta)
async function mortalWoundsA(ctx, unit, n, psy = false, opts = null) {
  if (!ctx.ask || !(n > 0)) return mortalWounds(ctx, unit, n, psy);   // opts.charOnly: «1 mortal wound on a CHARACTER model in that unit» (To Slay the Warmaster)
  let done = 0;
  if (unit && unit.flags && unit.flags.watcherInDark) unit.flags.watcherInDark(ctx);
  for (let i = 0; i < n; i++) {
    const a = U.alive(unit); if (!a.length) break;
    if (opts && opts.charOnly) { const cs = a.filter(m => U.isChar(m)); if (!cs.length) break; const hc0 = cs.filter(m => m.wounds < m.prof.W), pl0 = hc0.length ? hc0 : cs; let mc = pl0[0]; if (pl0.length > 1) { const pk = await ctx.ask('selectMwModel', unit.owner, { unit, options: pl0, wounds: n - i }, () => pl0[0]); if (pk && pl0.includes(pk)) mc = pk; } loseWounds(ctx, mc, 1, false, true, false, psy); done++; continue; }
    const nonc = a.filter(m => !U.isChar(m)); let pool;
    const hurtNC = nonc.filter(m => m.wounds < m.prof.W);
    if (hurtNC.length) pool = hurtNC; else if (nonc.length) pool = nonc;
    else { const hc = a.filter(m => m.wounds < m.prof.W); pool = hc.length ? hc : a; }
    const sig = m => JSON.stringify([m.name || m.kind || '', m.prof, m.wounds, (m.weapons || []).map(w => w.name)]);
    const reps = []; const seen = new Set(); for (const m of pool) { const s = sig(m); if (!seen.has(s)) { seen.add(s); reps.push(m); } }
    let m = pool[0];
    if (reps.length > 1) { const pick = await ctx.ask('selectMwModel', unit.owner, { unit, options: reps, wounds: n - i }, () => reps[0]); if (pick && pool.includes(pick)) m = pick; }
    loseWounds(ctx, m, 1, false, true, false, psy); done++;
  }
  if (done && ctx.game && ctx.game.offerStratagemWindow && unit && unit.owner != null) await ctx.game.offerStratagemWindow('unit.mortalSuffered', unit.owner, { unit, active: ctx.game.active });   // Shield Of Faith
  return done;
}
// 06.03 tirada de peligro: 1-2 falla -> 1 mortal, o 3 si todos los modelos son MONSTER/VEHICLE
function hazardRolls(ctx, unit, n, mod = 0, rr = false, pre = null) {
  const rolls = pre || ctx.dice.rollN(n); if (rr && !pre) for (let i = 0; i < rolls.length; i++) if (rolls[i] + mod <= 2) rolls[i] = ctx.dice.d6();   // repetir las tiradas fallidas (Elevated Strider / Dynamic Efficiency)
  let fails = rolls.filter(r => r + mod <= 2).length;
  const allMV = U.alive(unit).every(U.isMV);
  const mw = fails * (allMV ? 3 : 1); if (mw) { unit.flags = unit.flags || {}; unit.flags._hazardNow = true; try { mortalWounds(ctx, unit, mw); } finally { unit.flags._hazardNow = false; } }
  { const TR = ctx.game && ctx.game.atkTrace; if (TR) TR.push({ t: 'hazard', rolls: rolls.slice(), mod, fails, mortal: mw, unit, n }); }
  return { rolls, fails, mortal: mw };
}
// 15.02 Command Re-roll sobre tiradas de peligro: se tiran, se ofrece repetir una y se aplican las heridas mortales
async function hazardRollsA(ctx, unit, n, mod = 0, rr = false) {
  const rolls = ctx.dice.rollN(n); if (rr) for (let i = 0; i < rolls.length; i++) if (rolls[i] + mod <= 2) rolls[i] = ctx.dice.d6();
  const alt = rolls.some(r => r + mod <= 2) ? await offer(ctx, unit.owner, 'hazard', { rolls, unit }) : null;
  return hazardRolls(ctx, unit, n, mod, rr, alt || rolls);
}
// FNP 24.12: cada vez que un modelo fuera a perder una herida, D6: X+ evita la herida. Devuelve heridas realmente perdidas.
function loseWounds(ctx, m, n, byAttack, mortal = false, d1 = false, psy = false) {
  const cands = [m.mods.fnp || m.fnp || null, (m.unit.flags && m.unit.flags.fnpDyn ? m.unit.flags.fnpDyn(m) : null), psy ? (m.mods.fnpPsy || null) : null, psy ? (m.mods.fnpPsyNull || null) : null, mortal ? (m.mods.fnpMortal || null) : null, d1 ? (m.mods.fnpD1 || null) : null, (m.unit.flags && m.unit.flags._hazardNow && m.mods.fnpHazard) ? m.mods.fnpHazard : null, (byAttack && m.mods.fnpBS && m.unit.lastAttackerUnit && m.unit.lastAttackerUnit.battleShocked) ? m.mods.fnpBS : null].filter(Boolean); const fnp = cands.length ? Math.min(...cands) : null; let lost = n;
  if (fnp) { lost = 0; const rl = []; for (let i = 0; i < n; i++) { const r = ctx.dice.d6(); rl.push(r); if (r < fnp) lost++; } if (ctx.game && ctx.game.baFnpSucc) ctx.game.baFnpSucc(m, n - lost); const TR = ctx.game && ctx.game.atkTrace; if (TR) TR.push({ t: 'fnp', fnp, rolls: rl, lost, n, mortal, tu: m.unit }); }
  if (lost && m.unit.flags && m.unit.flags.woundRedirect) { const ru = m.unit.flags.woundRedirect; if (ru !== m.unit && ru.location === 'battlefield' && U.alive(ru).length) { const n2 = lost; lost = 0; mortalWounds(ctx, ru, n2); } }   // Thieves Of Pain
  m.wounds -= lost;
  if (mortal && lost && ctx.game && ctx.game.turn != null) { const g0 = ctx.game, u0 = m.unit, src = ctx.mwSrc || (byAttack && ctx.lastAtk && ctx.lastAtk.attackerUnit) || g0._actor || null; ((u0.flags ||= {}).mwLog ||= []).push({ k: g0.turn + ':' + g0.phase, n: lost, src }); }   // registro de heridas mortales sufridas (Hexwrought Reprisal)
  const gm = ctx.game; if (gm && gm.retalLog && lost) for (const R of gm.units) { if (!R.flags || !R.flags.retaliate || !R.flags.retaliate.length || R.owner === m.unit.owner || R.location !== 'battlefield') continue; if (gm.engagedWith(R).includes(m.unit)) gm.retalLog.push({ R, wounds: lost, destroyed: m.wounds <= 0 }); }
  if (m.wounds <= 0) destroyModel(ctx, m, byAttack); return lost;
}
async function offer(ctx, player, kind, payload) { return ctx.reroll ? ctx.reroll(kind, player, payload) : null; }
// Resuelve un lote de dados de ataque ya recogidos (04.03.3). attacks: [{S,AP,D,skill,...}] (un dado cada uno).
// Campos opcionales por ataque: hitMod,woundMod,critHit,critWound,autoHit,minHit (tirada natural mínima para impactar),
// lethal,sustained,devastating,twinLinked,precision,attackerOwner,noSave

// Tablas previas a cada tirada (preferencia del jugador): se muestran ANTES de tirar, con el número que hace falta.
const clampMod = m => Math.max(-1, Math.min(1, m || 0));
async function showTable(ctx, title, rows, player) { if (!ctx.game || ctx.game.showTables === false || !rows.length) return; await ctx.game.notify(`${title}\n${rows.join('\n')}`, player); }
const reqStr = n => n <= 2 ? '2+' : n > 6 ? '6 (solo natural)' : n + '+';
async function resolveAttackDice(ctx, attacks, target, opts = {}) {
  const dice = ctx.dice, attOwner = attacks.length ? (attacks[0].attackerOwner ?? 1 - target.owner) : 1 - target.owner;
  const tPool = (() => { const al = U.alive(target); if (!(target.attached && target.components)) return al; const bg = target.components.find(c => c.role === 'bodyguard'); const bm = bg ? al.filter(m => bg.models.includes(m)) : []; return bm.length ? bm : al; })();   // 19.02/05.02.01: unidad adjunta → mayor T entre los modelos bodyguard vivos
  const Tdef = opts.T ?? Math.max(...tPool.map(m => (m.mods && m.mods.supportWeapon && U.alive(target).length > 1) ? m.mods.supportWeapon : ((m.mods && m.mods.tOverride && m.mods.tOverride(target)) ?? U.cstat(m, 'T')) + ((m.unit && m.unit.flags && m.unit.flags.tBonusFn && typeof ((m.mods && m.mods.tOverride && m.mods.tOverride(target)) ?? m.prof.T) === 'number') ? m.unit.flags.tBonusFn(m) : 0)));   // Support Weapon: con otros modelos en la unidad, ese modelo tiene T3 mientras se resuelve el ataque
  const out = { hits: 0, wounds: 0, saved: 0, damaged: 0, mortal: 0, devMortal: 0 };
  // 1. HIT ROLLS (simultáneas)
  { const by = new Map(); for (const a of attacks) { const k = a.autoHit ? 'auto' : `${a.skill}|${clampMod(a.hitMod)}|${a.critHit || 6}`; const r = by.get(k) || { n: 0, a }; r.n++; by.set(k, r); }
    await showTable(ctx, `TIRADA PARA IMPACTAR (${attacks.length} dado${attacks.length === 1 ? '' : 's'})`, [...by.values()].map(({ n, a }) => a.autoHit ? `${n} ataque(s): impactan automáticamente.` : `${n} ataque(s): habilidad ${a.skill}+ ${clampMod(a.hitMod) ? (clampMod(a.hitMod) > 0 ? '+1' : '−1') + ' (modificador) ' : ''}→ necesitas ${reqStr(a.skill - clampMod(a.hitMod))}. 1 natural siempre falla; ${a.critHit || 6}+ natural es crítico.`), attOwner); }
  let hitRolls = dice.rollN(attacks.length);
  // repeticiones automáticas concedidas por efectos (antes de ofrecer Command Re-roll)
  hitRolls = hitRolls.map((r, i) => { const a = attacks[i]; if (!a || !a.rrHit || a.autoHit) return r;
    const fails = x => hitRoll(x, a.skill, a.hitMod || 0, a.critHit || 6, false).result === 'fail';
    const go = a.rrHit === 'all' ? fails(r) : a.rrHit === 'ones' ? r === 1 : (typeof a.rrHit === 'number' && r === a.rrHit) || (Array.isArray(a.rrHit) && a.rrHit.includes(r));
    return go ? dice.d6() : r; });
  { const fu = attacks[0] && attacks[0].attackerUnit; const fr = fu && fu.flags && fu.flags.freeRr;   // «re-roll one Hit roll» (p. ej. Quality de Code Chivalric)
    if (fr && fr.hit > 0 && (!fr.kw || fr.kw.some(k => U.unitHas(target, k)))) { const idx = hitRolls.findIndex((r, i) => { const a = attacks[i]; return a && !a.autoHit && hitRoll(r, a.skill, a.hitMod || 0, a.critHit || 6, false).result === 'fail'; });
      if (idx >= 0 && await ctx.ask('freeReroll', attOwner, { kind: 'hit', roll: hitRolls[idx], unit: fu }, () => true)) { fr.hit--; if (fr.either) { fr.wound = 0; fr.dmg = 0; } const nr = dice.d6(); if (ctx.notify) await ctx.notify(`${fu.name}: repite una tirada para impactar (${hitRolls[idx]}) → ${nr}.`, attOwner); hitRolls[idx] = nr; } } }
  { const fu = attacks[0] && attacks[0].attackerUnit; const bf = fu && fu.flags && fu.flags.branchingFates, key = ctx.turn + ':' + ctx.phase;   // Branching Fates: una vez por fase, un impacto/herida/daño pasa a 6 natural
    if (bf && bf.used !== key) { const idx = hitRolls.findIndex((r, i) => { const a = attacks[i]; return a && !a.autoHit && hitRoll(r, a.skill, a.hitMod || 0, a.critHit || 6, false).result === 'fail'; });
      if (idx >= 0 && await ctx.ask('changeRollSix', attOwner, { kind: 'hit', roll: hitRolls[idx], unit: fu }, () => true)) { bf.used = key; if (ctx.notify) await ctx.notify(`${fu.name}: Branching Fates cambia una tirada para impactar (${hitRolls[idx]}) a un 6 sin modificar.`, attOwner); hitRolls[idx] = 6; } } }
  { const cands = hitRolls.map((r, i) => ({ i, roll: r, model: attacks[i] && attacks[i].attModel, a: attacks[i] })).filter(c => c.a && !c.a.autoHit && hitRoll(c.roll, c.a.skill, c.a.hitMod || 0, c.a.critHit || 6, false).result === 'fail'); const ci = await sixChanger(ctx, 'hit', attOwner, cands); if (ci != null) hitRolls[ci] = 6; }
  const rr = (attacks[0] && attacks[0].noRerollHit) ? null : await offer(ctx, attOwner, 'hit', { rolls: hitRolls, attacks, unit: attacks[0] && attacks[0].attackerUnit });
  if (rr) hitRolls = rr; // el hook devuelve las tiradas con la repetición aplicada
  const woundsPending = [];
  for (let i = 0; i < attacks.length; i++) {
    const a = attacks[i], roll = hitRolls[i]; let res;
    if (roll === 1 && !a.autoHit && !a.melee && a.weapon && a.attackerUnit && a.attackerUnit.flags.blastEngagedMW && ctx.game && require('./weapons').has(a.weapon, 'BLAST').length && ctx.game.engagedWith(a.attackerUnit).includes(target)) a.attackerUnit.flags._blastMW = (a.attackerUnit.flags._blastMW || 0) + 1;   // Point Blank Barrage: Hit roll sin modificar de 1 con arma BLAST contra unidad enganchada
    if (a.autoHit) res = { result: 'hit' };
    else if (target.flags && target.flags.hitStop && target.flags.hitStop.key === (ctx.game ? ctx.game.turn + ':' + ctx.game.phase : null) && roll === target.flags.hitStop.v) res = { result: 'fail' };   // Flickering Reality: la secuencia de ataque termina (sin impacto ni efectos de crítico)
    else if (a.failHitMax && roll <= a.failHitMax) res = { result: 'fail' };           // 'fail on an unmodified hit roll of 1-N'
    else if (a.minHit && roll < a.minHit) res = { result: 'fail' }; // p.ej. fuego indirecto / snap shooting: solo 6 impacta
    else res = hitRoll(roll, a.skill, a.hitMod || 0, a.critHit || 6, false);
    if (a.snapNoCrit && res.result === 'crit') res = { result: 'hit' };                 // 15.09 snap shooting: los impactos no son críticos
    { const TR = ctx.game && ctx.game.atkTrace; if (TR) TR.push({ t: 'hit', roll, skill: a.skill, mod: a.hitMod || 0, crit: a.critHit || 6, auto: !!a.autoHit, res: res.result, forced: !!(a.failHitMax || a.minHit || a.snapNoCrit || (target.flags && target.flags.hitStop)), melee: !!a.melee, am: a.attModel, tg: target, wr: a.weapon && a.weapon.range, wn: a.wName }); }
    if (res.result === 'fail') continue;
    out.hits++;
    // Grot Shields (v1.7): se resuelve tras el bucle de impactos (final del paso Hit Rolls), no impacto a impacto
    { const hu = a.attackerUnit || (a.attModel && a.attModel.unit); if (a.attModel && hu && hu.flags) { const mm = (hu.flags.hitModelWeps ||= new Map()); const st = mm.get(a.attModel) || new Set(); st.add(String(a.wName || '')); mm.set(a.attModel, st); } }   // «este modelo ha impactado con esa arma» (por modelo, no por unidad)
    if (a.psychic && a.attModel && ctx.game && target.flags) (target.flags.psyHits ||= []).push({ k: ctx.game.turn + ':' + ctx.game.phase, model: a.attModel, unit: a.attackerUnit || a.attModel.unit });   // Ensorcelled Destruction/Annihilation: unidad alcanzada por ataques psíquicos esta fase
    if (res.result === 'crit' && !a.autoHit && a.precisionOnCritHit) a.precision = true;   // «on a Critical Hit, that attack has the [PRECISION] ability»
    if (res.result === 'crit' && !a.autoHit) {
      if (a.sustained) for (let k = 0, nS = a.sustained === 'D3' ? dice.d3() : a.sustained; k < nS; k++) { out.hits++; woundsPending.push({ a, crit: false }); }
      if (a.lethal && await ctx.ask('lethalHits', attOwner, { attack: a }, () => true)) { woundsPending.push({ a, auto: true }); continue; }
    }
    woundsPending.push({ a, crit: res.result === 'crit' });
  }
  // Grot Shields (v1.7): al final del paso Hit Rolls, si esos ataques apuntan a la unidad ORKS INFANTRY, el oponente repite: elige un impacto, termina su secuencia de ataque y tu unidad GRETCHIN sufre 1 herida mortal; hasta que no queden impactos o la unidad GRETCHIN sea destruida (los impactos restantes continúan; los extra de [Sustained Hits] también se resuelven uno a uno; un impacto crítico con [Lethal Hits] terminado no genera herida automática)
  { const gs = ctx.game && (ctx.game.hitShields || []).find(s => !s.ended && s.targets.includes(target) && s.attacker === (attacks[0] && (attacks[0].attackerUnit || (attacks[0].attModel && attacks[0].attModel.unit))) && U.alive(s.shield).length);
    if (gs) while (woundsPending.some(x => !x.a.autoHit) && U.alive(gs.shield).length) {   // FAQ v1.7: los impactos de armas [TORRENT] (automáticos) no son «hit rolls that result in a hit»
      const elig = woundsPending.filter(x => !x.a.autoHit);
      const pr = x => (x.auto ? 2 : 0) + (x.crit ? 1 : 0); const c = elig.length === 1 ? elig[0] : await ctx.ask('doubleCrossWound', attOwner, { wounds: elig.map(x => x.a), drukhari: gs.shield, reason: gs.name }, () => elig.reduce((m, x) => pr(x) > pr(m) ? x : m));
      const pick = elig.find(x => x === c || x.a === c) || elig[0]; woundsPending.splice(woundsPending.indexOf(pick), 1);
      if (ctx.notify) await ctx.notify(`${gs.name}: termina la secuencia de ataque de un impacto; ${gs.shield.name} sufre 1 herida mortal.`, gs.owner); await mortalWoundsA(ctx, gs.shield, 1); } }
  // 2. WOUND ROLLS
  { const ws = ctx.game && (ctx.game.woundShields || []).filter(s => !s.ended && s.target === target && s.damned.location === 'battlefield' && U.alive(s.damned).length);   // Mortal Thralls: «no roll is made; instead your DAMNED unit suffers a number of mortal wounds equal to the Damage characteristic»
    if (ws && ws.length) { const T2 = require('./terrain');
      for (let i = woundsPending.length - 1; i >= 0; i--) { const pw = woundsPending[i]; if (pw.auto) continue; const aa = pw.a; if (!aa.attackerUnit || !aa.attModel || !aa.weapon) continue;
        const sh = ws.find(s => s.attacker === aa.attackerUnit && U.alive(s.damned).length); if (!sh) continue;
        if (!U.alive(sh.damned).some(o => T2.visible(aa.attModel, o, ctx.game.env()))) continue;
        let err; try { err = ctx.game.targetError(aa.attackerUnit, aa.attModel, aa.weapon, sh.damned, { kind: aa.indirectWeapon ? 'indirect' : 'normal' }); } catch (e) { err = 'x'; } if (err) continue;
        woundsPending.splice(i, 1); const nMW = typeof aa.D === 'number' ? aa.D : dice.expr(aa.D);
        if (ctx.notify) await ctx.notify(`${sh.name}: no se tira para herir; ${sh.damned.name} sufre ${nMW} herida(s) mortal(es) (Daño del ataque).`, sh.owner);
        await mortalWoundsA(ctx, sh.damned, nMW); } } }
  const need = woundsPending.filter(p => !p.auto);
  { const by = new Map(); for (const p of need) { const a = p.a, Tm = a.targetT ?? Tdef; const k = `${a.S}|${Tm}|${clampMod(a.woundMod)}|${a.critWound || 6}`; const r = by.get(k) || { n: 0, a, Tm }; r.n++; by.set(k, r); }
    await showTable(ctx, `TIRADA PARA HERIR (${need.length} dado${need.length === 1 ? '' : 's'})`, [...by.values()].map(({ n, a, Tm }) => `${n} impacto(s): Fuerza ${a.S} contra Resistencia ${Tm} → ${reqStr(woundNeeded(a.S, Tm) - clampMod(a.woundMod))}${clampMod(a.woundMod) ? ' (con modificador ' + (clampMod(a.woundMod) > 0 ? '+1' : '−1') + ')' : ''}. 1 natural siempre falla; ${a.critWound || 6}+ natural es crítico.`), attOwner); }
  let wr = dice.rollN(need.length);
  wr = wr.map((r, i) => { const p = need[i]; const a = p && p.a; if (!a || !a.rrWound) return r;
    const fails = x => woundRoll(x, a.S, a.targetT ?? Tdef, a.woundMod || 0, a.critWound || 6).result === 'fail';
    const go = a.rrWound === 'all' ? fails(r) : a.rrWound === 'ones' ? r === 1 : (typeof a.rrWound === 'number' && r === a.rrWound) || (Array.isArray(a.rrWound) && a.rrWound.includes(r));
    return go ? dice.d6() : r; });
  { const fu = attacks[0] && attacks[0].attackerUnit; const fr = fu && fu.flags && fu.flags.freeRr;   // «re-roll one Wound roll»
    if (fr && fr.wound > 0 && (!fr.kw || fr.kw.some(k => U.unitHas(target, k)))) { const idx = wr.findIndex((r, i) => { const p = need[i]; const a = p && p.a; return a && woundRoll(r, a.S, a.targetT ?? Tdef, a.woundMod || 0, a.critWound || 6).result === 'fail'; });
      if (idx >= 0 && await ctx.ask('freeReroll', attOwner, { kind: 'wound', roll: wr[idx], unit: fu }, () => true)) { fr.wound--; if (fr.either) { fr.hit = 0; fr.dmg = 0; } const nr = dice.d6(); if (ctx.notify) await ctx.notify(`${fu.name}: repite una tirada para herir (${wr[idx]}) → ${nr}.`, attOwner); wr[idx] = nr; } } }
  { const fu = attacks[0] && attacks[0].attackerUnit; const bf = fu && fu.flags && fu.flags.branchingFates, key = ctx.turn + ':' + ctx.phase;
    if (bf && bf.used !== key) { const idx = wr.findIndex((r, i) => { const p = need[i]; const a = p && p.a; return a && woundRoll(r, a.S, a.targetT ?? Tdef, a.woundMod || 0, a.critWound || 6).result === 'fail'; });
      if (idx >= 0 && await ctx.ask('changeRollSix', attOwner, { kind: 'wound', roll: wr[idx], unit: fu }, () => true)) { bf.used = key; if (ctx.notify) await ctx.notify(`${fu.name}: Branching Fates cambia una tirada para herir (${wr[idx]}) a un 6 sin modificar.`, attOwner); wr[idx] = 6; } } }
  { const cands = wr.map((r, i) => { const p = need[i]; const a = p && p.a; return { i, roll: r, model: a && a.attModel, a }; }).filter(c => c.a && woundRoll(c.roll, c.a.S, c.a.targetT ?? Tdef, c.a.woundMod || 0, c.a.critWound || 6).result === 'fail'); const ci = await sixChanger(ctx, 'wound', attOwner, cands); if (ci != null) wr[ci] = 6; }
  wr = (await offer(ctx, attOwner, 'wound', { rolls: wr, items: need, unit: attacks[0] && attacks[0].attackerUnit })) || wr;
  const toSave = []; let wi = 0;
  for (const p of woundsPending) {
    const a = p.a;
    if (p.auto) { out.wounds++; toSave.push({ a, crit: false }); continue; }
    const Tm = a.targetT ?? Tdef; let roll = wr[wi++]; let r = woundRoll(roll, a.S, Tm, a.woundMod || 0, a.critWound || 6);
    if (r.result === 'fail' && a.twinLinked) { roll = dice.d6(); r = woundRoll(roll, a.S, Tm, a.woundMod || 0, a.critWound || 6); } // 24.38
    { const TR = ctx.game && ctx.game.atkTrace; if (TR) TR.push({ t: 'wound', roll, S: a.S, T: Tm, mod: a.woundMod || 0, crit: a.critWound || 6, res: r.result, am: a.attModel, tg: target, wn: a.wName }); }
    if (r.result === 'fail') continue;
    out.wounds++; toSave.push({ a, crit: r.result === 'crit' });
  }
  // [DEVASTATING WOUNDS]: la secuencia de ese ataque termina; mortales = D (tras el daño normal)
  for (const t of toSave) if (t.crit && t.a.apOnCrit != null) t.a = { ...t.a, AP: -t.a.apOnCrit };   // «on a Critical Wound, that attack has an AP of -N»
  for (const t of toSave) if (t.crit && t.a.apBonusOnCrit) t.a = { ...t.a, AP: t.a.AP - t.a.apBonusOnCrit };   // «on a Critical Wound, improve the AP of that attack by N»
  for (const t of toSave) if (t.crit && t.a.precisionOnCrit) t.a.precision = true;       // «on a Critical Wound, that attack has the [PRECISION] ability»
  const mortalQueue = [], saves = []; let precGroup = null; const ioAct = new Set();
  for (const t of toSave) {
    if (t.crit && t.a.devastating && t.a.devCap && t.a.attackerUnit && t.a.attackerUnit.flags) {   // límite de heridas por turno con DEVASTATING WOUNDS (Black Crusade)
      const f = t.a.attackerUnit.flags, key = ctx.game ? ctx.game.round + ':' + ctx.game.turn : '0'; if (f._devCapKey !== key) { f._devCapKey = key; f._devCapN = 0; }
      if (f._devCapN >= t.a.devCap) { saves.push(t); continue; } f._devCapN++; }
    if (t.crit && t.a.devastating) mortalQueue.push(t.a); else saves.push(t); }
  for (const t of toSave) if (t.a.mwWound) for (let i = 0; i < t.a.mwWound; i++) mortalQueue.push({ ...t.a, D: 1, devastating: false });   // Rapturous Blows: 1 mortal por herida, además del daño normal
  const normal = [];
  { const ds = ctx.game && (ctx.game.saveShields || []).filter(s => !s.ended && s.target === target && U.alive(s.drukhari).length);   // Double-cross (v1.7, 9-dic-2026): al final del paso Wound Rolls, si tu unidad DRUKHARI está engaged con la unidad atacante, el oponente repite: elige una herida, termina su secuencia de ataque y tu unidad DRUKHARI sufre heridas mortales = D; hasta que no queden heridas o la unidad DRUKHARI sea destruida (el daño sobrante se pierde; las heridas críticas [Devastating Wounds] ya no están en el «pool»)
    if (ds && ds.length) { const dN = a => typeof a.D === 'number' ? a.D : 3.5;
      for (const sh of ds) { const eng = a => a.attackerUnit && ctx.game.engagedWith(a.attackerUnit).includes(sh.drukhari);
        while (U.alive(sh.drukhari).length) { const pool = saves.filter(x => eng(x.a)); if (!pool.length) break;
          const c = pool.length === 1 ? pool[0] : await ctx.ask('doubleCrossWound', attOwner, { wounds: pool.map(x => x.a), drukhari: sh.drukhari, reason: sh.name }, () => pool.reduce((m, x) => dN(x.a) < dN(m.a) ? x : m));
          const pick = pool.find(x => x === c || x.a === c) || pool[0]; saves.splice(saves.indexOf(pick), 1);
          const nMW = typeof pick.a.D === 'number' ? pick.a.D : dice.expr(pick.a.D);
          if (ctx.notify) await ctx.notify(`${sh.name}: termina la secuencia de ataque de una herida; ${sh.drukhari.name} sufre ${nMW} herida(s) mortal(es) (Daño del ataque).`, sh.owner);
          await mortalWoundsA(ctx, sh.drukhari, nMW); } } } }
  { const sw = target.flags && target.flags.shamblingWall;   // Shambling Wall (v1.7): al final del paso Wound Rolls, si tu unidad POXWALKERS es visible para la unidad atacante, el oponente repite: elige una herida, termina su secuencia de ataque y se destruyen tantos POXWALKERS como el Daño; hasta que no queden heridas o la unidad POXWALKERS sea destruida (el daño sobrante se pierde)
    if (sw && sw.unit && ctx.game && ctx.game.env) { const T = require('./terrain'), env = ctx.game.env(), dN = a => typeof a.D === 'number' ? a.D : 3.5, vis = a => a.attModel && U.alive(sw.unit).some(o => T.visible(a.attModel, o, env));
      while (U.alive(sw.unit).length) { const pool = saves.filter(x => vis(x.a)); if (!pool.length) break;
        const c = pool.length === 1 ? pool[0] : await ctx.ask('doubleCrossWound', attOwner, { wounds: pool.map(x => x.a), drukhari: sw.unit, reason: 'Shambling Wall' }, () => pool.reduce((m, x) => dN(x.a) < dN(m.a) ? x : m));
        const pick = pool.find(x => x === c || x.a === c) || pool[0]; saves.splice(saves.indexOf(pick), 1);
        const nD = typeof pick.a.D === 'number' ? pick.a.D : dice.expr(pick.a.D), pk = U.alive(sw.unit).slice(0, nD); pk.forEach(x => { x.wounds = 0; destroyModel(ctx, x, true); });
        if (ctx.notify) await ctx.notify(`Shambling Wall: termina la secuencia de ataque de una herida; ${pk.length} Poxwalkers son destruidos.`, target.owner); } } }
  if (!(saves.length && !saves.every(s => s.a.noSave)) && mortalQueue.some(x => x.precision) && ctx.precisionGroups && U.alive(target).length) {   // 24.28.01 sin tiradas de salvación: igualmente se elige el grupo CHARACTER
    const groups0 = makeGroups(target), cand = ctx.precisionGroups(defaultOrder(groups0), mortalQueue.find(x => x.precision));
    if (cand.length) { const g = await ctx.ask('precisionGroup', attOwner, { groups: cand }, () => cand[0]); if (g) precGroup = g; } }
  if (saves.length && !saves.every(s => s.a.noSave)) {
    // 3. SAVE ROLLS
    const groups = makeGroups(target);
    const perms = a => a.length <= 1 ? [a] : a.flatMap((x, i) => perms(a.filter((_, j) => j !== i)).map(r => [x, ...r])); const orders = groups.length <= 6 ? perms(groups).filter(validOrder) : [defaultOrder(groups)];
    let order = await ctx.ask('allocationOrder', target.owner, { groups, orders, attacks: saves.map(s => s.a) }, () => defaultOrder(groups));
    if (!validOrder(order)) order = defaultOrder(groups);
    // [PRECISION] 24.28: al inicio del paso de orden de asignación
    const precAtks = [...saves.map(s => s.a), ...mortalQueue].filter(x => x.precision);   // 24.28.01: los ataques PRECISION+DEVASTATING (ya en mortalQueue) también eligen grupo
    if (precAtks.length && ctx.precisionGroups) {
      const cand = ctx.precisionGroups(order, precAtks[0]); // grupos CHARACTER con modelo visible
      if (cand.length) { const g = await ctx.ask('precisionGroup', attOwner, { groups: cand }, () => cand[0]); if (g) { order = [g, ...order.filter(x => x !== g)]; precGroup = g; } }
    }
    { const rows = []; for (const g of groups) { const m0 = g.models.find(x => !x.destroyed) || g.models[0]; if (!m0) continue; const apSet = new Map(); for (const s of saves) apSet.set(s.a.AP || 0, (apSet.get(s.a.AP || 0) || 0) + 1);
        for (const [ap, n] of apSet) { const armour = m0.prof.Sv - ap; const best = m0.prof.InSv != null ? Math.min(armour, m0.prof.InSv) : armour; rows.push(`${n} salvación(es) de ${m0.unit.name}${groups.length > 1 ? ' (' + (m0.name || 'modelo') + ')' : ''}: Sv ${m0.prof.Sv}+, AP ${ap}${m0.prof.InSv != null ? ', invulnerable ' + m0.prof.InSv + '+' : ''} → necesitas ${reqStr(best)}. 1 natural siempre falla.`); } }
      await showTable(ctx, `TIRADA DE SALVACIÓN (${saves.length} dado${saves.length === 1 ? '' : 's'})`, rows, target.owner); }
    let sv = dice.rollN(saves.length);
    sv = (await offer(ctx, target.owner, 'save', { rolls: sv, items: saves, unit: target })) || sv;
    const list = sv.map((roll, i) => ({ roll, a: saves[i].a })).sort((x, y) => x.roll - y.roll);
    // 4. INFLICT DAMAGE: de menor a mayor
    for (const s of list) {
      while (order.length && order[0].models.every(m => m.destroyed)) order.shift();
      if (!order.length) break;
      let g = order[0]; let a = s.a;
      let visOnly = null;   // Boarding Actions (Allocating Attacks): en una unidad sin heridas perdidas, el ataque a distancia solo puede asignarse a un modelo visible para alguno de la unidad atacante; si no hay, el ataque termina
      if (ctx.game && ctx.game.scenario && ctx.game.scenario.boarding && !a.melee && !a.explosiveClearance && a.attackerUnit && U.alive(target).every(x => x.wounds >= x.prof.W)) {
        const Tt = require('./terrain'), env = ctx.game.env(), shooters = U.alive(a.attackerUnit), vis = x => shooters.some(sm => Tt.visible(sm, x, env));
        const gi = order.find(o => o.models.some(x => !x.destroyed && vis(x)));
        if (!gi) { if (ctx.notify) await ctx.notify('Boarding Actions: ningún modelo del objetivo es visible; el ataque termina.', target.owner); continue; }
        g = gi; visOnly = { ...gi, models: gi.models.filter(x => !x.destroyed && vis(x)) }; }
      if (a.precision && target.flags && target.flags.selflessBodyguard && g.models.some(x => !x.destroyed && U.modelKw(x).includes('CHARACTER'))) {   // Selfless Bodyguard
        const bg = order.filter(o => o !== g && o.models.some(x => !x.destroyed && !U.modelKw(x).includes('CHARACTER')));
        if (bg.length) { const r = dice.d6(); if (ctx.notify) await ctx.notify(`Selfless Bodyguard: tirada ${r} (2+) para asignar el ataque PRECISION a un Bodyguard en lugar del CHARACTER.`, target.owner); if (r >= 2) { const cg = bg.length > 1 ? await ctx.ask('precisionGroup', target.owner, { groups: bg }, () => bg[0]) : bg[0]; g = bg.includes(cg) ? cg : bg[0]; } } }
      const gSel = visOnly || g, pick = await ctx.ask('selectModel', target.owner, { group: gSel }, () => pickModel(gSel));
      const m = (pick && !pick.destroyed && (!visOnly || visOnly.models.includes(pick))) ? pick : pickModel(gSel);
      if (ctx.game && ctx.game.baApBonus && ctx.game.baApBonus(m)) a = { ...a, AP: (a.AP || 0) - 1 };   // Hull Breach: Compartment venteado, +1 AP al asignar el ataque
      if (a.melee && a.attackerUnit && m.unit.flags && m.unit.flags.brutalAttr) { const bc = m.unit.flags.brutalAttr.counts; bc.set(a.attackerUnit, (bc.get(a.attackerUnit) || 0) + 1); }   // Brutal Attrition: cuenta cada ataque cuerpo a cuerpo asignado
      if (a.melee && m.unit.flags && m.unit.flags.lethalIchor && a.attackerUnit && a.attackerUnit.flags) { const li = (m.unit.flags.ichorHits ||= new Map()); li.set(a.attackerUnit, (li.get(a.attackerUnit) || 0) + 1); }   // Lethal Ichor: ataque cuerpo a cuerpo asignado a esta unidad
      if (!a.melee && s.roll === 6 && m.unit.flags && m.unit.flags.repulsorGrid && a.attackerUnit && a.attackerUnit.flags) a.attackerUnit.flags._rgMW = (a.attackerUnit.flags._rgMW || 0) + 1;   // Repulsor Grid: salvación sin modificar de 6 → 1 mortal al atacante tras disparar
      let fails, swPox = null;
      // Shambling Wall (v1.7): se resuelve ahora por bucle de heridas al final del paso Wound Rolls (ver más arriba), no ataque a ataque
      if (s.roll === 1 && m.unit.flags && m.unit.flags.saveRr1) { const r2 = dice.d6(); if (ctx.game) await ctx.game.notify(`${m.unit.name}: salvación de 1 repetida → ${r2}.`, target.owner); s.roll = r2; }   // Fate Syphoning
      if (!swPox && s.roll === 1 && m.unit.flags && m.unit.flags.invRr1 && m.prof.InSv != null && m.prof.InSv < m.prof.Sv - (a.AP || 0)) { const r2 = dice.d6(); if (ctx.game) await ctx.game.notify(`${m.unit.name}: salvación invulnerable de 1 repetida → ${r2}.`, target.owner); s.roll = r2; }
      { const ee = m.eagleEye; if (ee && ctx.game) { const k = ctx.game.turn + ':' + ctx.game.phase; const eo = ctx.game.opbEnh(m.unit, 'Eagle’s Eye'); if (ctx.game.opbAvail(eo.key)) { await ctx.game.opbUse(eo); ee.key = k; if (ctx.notify) await ctx.notify(`Eagle’s Eye: ${m.unit.name} tiene salvación invulnerable 3+ hasta el final de la fase (una vez por batalla).`, m.unit.owner); } } }
      { const io = m.mods && m.mods.invOnce; if (io && ctx.game) {   // v1.7 The Emperor's Shield: una vez por batalla (por ejército), 3+ invulnerable mientras se asignan estos ataques
          if (!ioAct.has(m) && ctx.game.opbAvail(io.opb.key) && (m.prof.InSv == null || m.prof.InSv > io.x) && await ctx.game.ask('useUnitAbility', m.unit.owner, { unit: m.unit, ability: io.name, text: `${m.unit.name}: ¿usar ${io.name} (una vez por batalla)? Tendrá salvación invulnerable ${io.x}+ contra estos ataques.` }, () => true)) { await ctx.game.opbUse(io.opb); ioAct.add(m); if (ctx.notify) await ctx.notify(`${io.name}: ${m.unit.name} tiene salvación invulnerable ${io.x}+ contra estos ataques.`, m.unit.owner); } } }
      let invS = m.prof.InSv; if (m.eagleEye && ctx.game && m.eagleEye.key === ctx.game.turn + ':' + ctx.game.phase && (invS == null || invS > 3)) invS = 3; if (!a.melee && m.prof.InSvR != null && (invS == null || m.prof.InSvR < invS)) invS = m.prof.InSvR; if (m.unit && m.unit.flags && m.unit.flags.invFn) { const iv0 = m.unit.flags.invFn(m); if (iv0 != null && (invS == null || iv0 < invS)) invS = iv0; } if (!a.melee && m.unit && m.unit.flags && m.unit.flags.invRangedFn) { const iv = m.unit.flags.invRangedFn(m); if (iv != null && (invS == null || iv < invS)) invS = iv; }   // Defence Line: 4++ para INFANTRY con Benefit of Cover por esta fortificación
      if (!a.melee && a.attModel && ctx.game && (U.modelKw(m).includes('INFANTRY') || U.unitKeywords(m.unit).has('INFANTRY')) && !(m.unit.flags && m.unit.flags.noCover)) { const dl = ctx.game.units.filter(f => f.owner === m.unit.owner && f.location === 'battlefield' && U.alive(f).length && ((f.sheet && f.sheet.rules && f.sheet.rules.abilities) || []).some(x => { const mm = /while an? ((?:[a-z]+ )*?)infantry model has the benefit of cover as a result of this (?:fortification|terrain feature)/i.exec(String(x.text || '')); return !!mm && (!mm[1].trim() || mm[1].trim().toUpperCase().split(/ (?=[A-Z])/).every(k => U.unitKeywords(m.unit).has(k)) || U.unitKeywords(m.unit).has(mm[1].trim().toUpperCase())); })).flatMap(f => U.alive(f)); if (dl.length && require('./terrain').fortBlocked(a.attModel, m, dl)) invS = invS == null ? 4 : Math.min(invS, 4); }
      if (!a.melee && ctx.game && (m.z || 0) > 0.05) { const pf = require('./terrain').perchedOn(m, ctx.game.units); if (pf && pf.owner === m.unit.owner && pf.flags.skyshieldInv && (invS == null || pf.flags.skyshieldInv < invS)) invS = pf.flags.skyshieldInv; }   // Skyshield Landing Pad: 5+ invulnerable contra ataques a distancia sobre la plataforma
      if (ioAct.has(m) && (invS == null || m.mods.invOnce.x < invS)) invS = m.mods.invOnce.x;
      if (m.mods && m.mods.invCond) for (const c of m.mods.invCond) if (c.fn(a, m) && (invS == null || c.x < invS)) invS = c.x;   // salvaciones invulnerables condicionales (Malefic Wardings)
      if (swPox) fails = false;
      else if (s.roll === 1) fails = false;
      else if (invS != null && s.roll >= invS) fails = true;
      else if (s.roll + (a.AP || 0) + ((!a.melee && m.unit.flags && m.unit.flags.svRangedBonus) || 0) + ((m.unit.flags && m.unit.flags.svBonus) || 0) + ((m.unit.flags && m.unit.flags.svBonusFn) ? m.unit.flags.svBonusFn(a, m) : 0) >= m.prof.Sv) fails = true;
      else fails = false;
      if (!fails && s.roll !== 6 && !swPox) { const ci = await sixChanger(ctx, 'save', target.owner, [{ i: 0, roll: s.roll, model: m }]); if (ci != null) { s.roll = 6; fails = (invS != null && 6 >= invS) || 6 + (a.AP || 0) + ((!a.melee && m.unit.flags && m.unit.flags.svRangedBonus) || 0) + ((m.unit.flags && m.unit.flags.svBonus) || 0) >= m.prof.Sv; } }
      { const TR = ctx.game && ctx.game.atkTrace; if (TR) TR.push({ t: 'save', roll: s.roll, AP: a.AP || 0, Sv: m.prof.Sv, inv: invS == null ? null : invS, profInv: m.prof.InSv, profInvR: m.prof.InSvR, tu: m.unit, melee: !!a.melee, saved: !!fails, special: !!(swPox || (m.unit.flags && (m.unit.flags.svBonus || m.unit.flags.svBonusFn || m.unit.flags.svRangedBonus)) || (m.mods && m.mods.invCond)) }); }
      if (fails) { out.saved++; continue; }
      let dzNow = false; if (ctx.game && ctx.game.offerStratagemWindow && ctx.game.stratagems && U.unitKeywords(target).has('THOUSAND SONS')) { ctx.game._dzNext = null; await ctx.game.offerStratagemWindow('save.failed', target.owner, { unit: target, model: m, attack: a, active: ctx.game.active }); dzNow = !!(ctx.game._dzNext && ctx.game._dzNext.model === m); ctx.game._dzNext = null; }   // Destined By Fate
      let D;
      if (a.dmgSet != null) D = a.dmgSet; else if (typeof a.D === 'number') D = a.D;
      else { const dm = /^D(3|6)([+-]\d+)?$/i.exec(String(a.D).trim());
        if (dm && ctx.game && ctx.game.actOfFaith) { let raw = dice.d6(); const sub = await ctx.game.actOfFaith('damage', attOwner, { rolls: [raw], unit: a.attackerUnit }); if (sub) raw = sub[0]; { const bf = a.attackerUnit && a.attackerUnit.flags && a.attackerUnit.flags.branchingFates, key = ctx.game.turn + ':' + ctx.game.phase; if (bf && bf.used !== key && raw < 6 && await ctx.game.ask('changeRollSix', attOwner, { kind: 'damage', roll: raw, unit: a.attackerUnit }, () => true)) { bf.used = key; await ctx.game.notify(`${a.attackerUnit.name}: Branching Fates cambia una tirada de daño (${raw}) a un 6 sin modificar.`, attOwner); raw = 6; } } D = (dm[1] === '3' ? Math.ceil(raw / 2) : raw) + (dm[2] ? +dm[2] : 0); }   // Acts of Faith / Strands of Fate: la tirada de daño también puede sustituirse
        else D = dice.expr(a.D); }
      { const fr = a.attackerUnit && a.attackerUnit.flags && a.attackerUnit.flags.freeRr; if (fr && fr.dmg > 0 && typeof a.D !== 'number' && a.dmgSet == null && (!fr.kw || fr.kw.some(k => U.unitHas(target, k))) && ctx.game && await ctx.game.ask('freeReroll', attOwner, { kind: 'damage', roll: D, unit: a.attackerUnit }, () => true)) { fr.dmg--; if (fr.either) { fr.hit = 0; fr.wound = 0; } const nd = dice.expr(a.D); await ctx.game.notify(`${a.attackerUnit.name}: repite una tirada de daño (${D}) → ${nd}.`, attOwner); D = nd; } }
      if (a.rrDmg && (!a.rrDmgModelKw || a.rrDmgModelKw.some(k => U.modelKw(m).includes(k))) && typeof a.D !== 'number' && a.dmgSet == null && !/^\d+$/.test(String(a.D).trim())) {   // atk.rr damage (Structural Collapse): "re-roll a Damage roll of 1" / "re-roll the Damage roll"
        const dmod = (/^D[36]([+-]\d+)?$/i.exec(String(a.D).trim()) || [])[1], base = D - (dmod ? +dmod : 0);
        const go = a.rrDmg === 'all' ? (ctx.game ? await ctx.game.ask('freeReroll', attOwner, { kind: 'damage', roll: D, unit: a.attackerUnit }, () => base <= 2) : false) : base === a.rrDmg;
        if (go) { const nd = dice.expr(a.D); if (ctx.game && ctx.game.notify) await ctx.game.notify(`${a.attackerUnit ? a.attackerUnit.name : 'Ataque'}: repite la tirada de daño (${D}) → ${nd}.`, attOwner); D = nd; } }
      if (m.mods && m.mods.dmgTo1 && ctx.game && m.mods.dmgTo1 === ctx.game.turn + ':' + ctx.game.phase) D = 1;   // Auramite And Adamantine: cambia la característica de Daño a 1
      D = (await offer(ctx, attOwner, 'damage', { value: D, attack: a, unit: a.attackerUnit })) ?? D;
      for (const x of a.damageModEx || []) if (x.only ? m === x.only : !U.modelKw(m).includes(x.excl)) D += x.n;
      D = Math.max(0, D + (a.damageMod || 0)); if (a.dmgHalve) D = Math.ceil(D / 2);
      if (D > 0 && m.unit && m.unit.flags && m.unit.flags.adamantineMantle) { const W9 = require('./weapons'); D = (a.weapon && (W9.has(a.weapon, 'MELTA').length || W9.has(a.weapon, 'TORRENT').length)) ? 1 : Math.max(1, D - 1); }   // Adamantine Mantle (Firestorm, 11e): -1 Daño; MELTA/TORRENT → Daño 1
      if (dzNow) { D = 0; if (ctx.game && ctx.game.notify) await ctx.game.notify(`Destined By Fate: la característica de Daño de ese ataque pasa a 0.`, target.owner); }
      if (D > 0 && m.mods && dzOk(m.mods.dmgZeroOnce, ctx) && ctx.game && await ctx.game.ask('useUnitAbility', m.unit.owner, { unit: m.unit, ability: m.mods.dmgZeroOnce.name || 'Resilient Organism', text: `Ataque con Daño ${D} asignado a ${m.label || 'este modelo'}: ¿cambiar su Daño a 0 (${m.mods.dmgZeroOnce.label || 'una vez por batalla'})?` }, () => D >= 3)) { dzUse(m.mods.dmgZeroOnce, ctx); D = 0; await ctx.game.notify(`${m.mods.dmgZeroOnce.name || 'Resilient Organism'}: el Daño del ataque pasa a 0.`, m.unit.owner); }
      if (swPox) { const pk = U.alive(swPox).slice(0, D); pk.forEach(x => { x.wounds = 0; destroyModel(ctx, x, true); }); out.damaged++; if (ctx.game && ctx.game.notify) await ctx.game.notify(`Shambling Wall: no hay tirada de salvación; ${pk.length} Poxwalkers son destruidos.`, target.owner); continue; }
      { const TR = ctx.game && ctx.game.atkTrace; if (TR) TR.push({ t: 'dmg', D, wBefore: m.wounds, formula: String(a.D) }); }
      out.damaged++; ctx.lastAtk = a; if (a.attackerUnit) m.unit.lastAttackerUnit = a.attackerUnit; loseWounds(ctx, m, Math.min(D, m.wounds), true, false, (a.baseD !== undefined ? a.baseD : a.D) === 1, !!a.psychic);
    }
  }
  // Mortales tras el daño normal
  for (const a of mortalQueue) {
    if (!U.alive(target).length) break;
    let D = typeof a.D === 'number' ? a.D : dice.expr(a.D);
    // Un solo modelo por herida crítica: se elige según 06.02 y el resto se pierde
    const al = U.alive(target), nonc = al.filter(m => !U.isChar(m)), hn = nonc.filter(m => m.wounds < m.prof.W);
    const pg = a.precision && precGroup ? precGroup.models.filter(x => !x.destroyed) : [];   // 24.28.01: primero al grupo CHARACTER elegido (si no está destruido)
    const pool = pg.length ? pg : hn.length ? hn : nonc.length ? nonc : (al.filter(m => m.wounds < m.prof.W).length ? al.filter(m => m.wounds < m.prof.W) : al);
    const m = pool[0]; if (D > 0 && m.mods && dzOk(m.mods.dmgZeroOnce, ctx) && ctx.game && await ctx.game.ask('useUnitAbility', m.unit.owner, { unit: m.unit, ability: m.mods.dmgZeroOnce.name || 'Resilient Organism', text: `Ataque con Daño ${D} asignado: ¿cambiar su Daño a 0 (${m.mods.dmgZeroOnce.label || 'una vez por batalla'})?` }, () => D >= 3)) { dzUse(m.mods.dmgZeroOnce, ctx); D = 0; await ctx.game.notify(`${m.mods.dmgZeroOnce.name || 'Resilient Organism'}: el Daño del ataque pasa a 0.`, m.unit.owner); }
    ctx.lastAtk = a; if (a.attackerUnit) m.unit.lastAttackerUnit = a.attackerUnit; const lost = loseWounds(ctx, m, Math.min(D, m.wounds), true, true, false, !!a.psychic); out.devMortal += lost;
  }
  for (const t of toSave) if (t.crit && t.a.mwOnCrit && U.alive(target).length && !(t.a.mwOnCrit.exclKw && U.unitKeywords(target).has(t.a.mwOnCrit.exclKw))) {   // «on a Critical Wound, that unit suffers D6 mortal wounds»
    const n = dice.expr(String(t.a.mwOnCrit.n)); if (ctx.notify) await ctx.notify(`Herida crítica: ${target.name} sufre ${n} herida(s) mortal(es).`, attOwner); await mortalWoundsA(ctx, target, n); }
  return out;
}
module.exports = { destroyModel, loseWounds, woundNeeded, hitRoll, woundRoll, makeGroups, validOrder, defaultOrder, mortalWounds, mortalWoundsA, hazardRolls, hazardRollsA, resolveAttackDice, sixChanger };
