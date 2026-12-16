'use strict';
const G = require('./geom');
// Modelos y unidades. Perfil: {M,T,Sv,InSv,W,Ld,OC}. Sv/InSv/Ld = número del "N+" (o null si no tiene InSv). OC null = '-'.
let _id = 1;
function mkModel(o) {
  return Object.assign({ id: _id++, x: 0, y: 0, z: 0, r: 0.5, len: 0, rot: 0, h: 1, keywords: [], weapons: [], destroyed: false, onBattlefield: true, mods: {} }, o,
    { wounds: o.wounds ?? o.prof.W, M0: o.prof && o.prof.M, base0: Object.assign({}, o.prof) });   // M0: movimiento de la hoja de datos (para «ignorar modificadores a M»)
}
function mkUnit(o) {
  const u = Object.assign({ id: _id++, owner: 0, name: '', models: [], keywords: [], battleShocked: false, flags: {}, location: 'battlefield' }, o);
  u.models.forEach(m => m.unit = u);
  u.startingStrength = u.startingStrength ?? u.models.length; // Apéndice: nº de modelos al inicio de la primera ronda
  return u;
}
const alive = u => u.models.filter(m => !m.destroyed);
// Apéndice "Mixed keywords": la unidad tiene todas las palabras clave de todos sus modelos; los modelos no ganan las de los demás.
// 19.03 FAQ: los modelos destruidos no aportan sus palabras clave: en una unidad adjunta, solo cuentan los componentes (bodyguard/líder/apoyo) que conservan algún modelo vivo
const unitKeywords = u => { let base = u.keywords; if (u.components && u.components.length) { const live = u.components.filter(c => c && c.keywords && c.models && c.models.some(m => !m.destroyed)); if (live.length) base = live.flatMap(c => c.keywords); } const ks = new Set([...base, ...alive(u).flatMap(m => m.keywords)]); if (U_B.sc && U_B.sc.boarding) ks.delete('FLY'); return ks; };
const unitHas = (u, k) => unitKeywords(u).has(k);
// Palabras clave del modelo: las propias; si la hoja de datos no las reparte por modelo, las de la unidad de origen (un líder adjuntado conserva las suyas, no las del cuerpo de guardia)
const modelKw = m => { const own = m.keywords || [], u = m.unit; if (!u) return own; const c = (u.components || []).find(x => x && x.models && x.models.includes(m)); const src = (c && c.keywords) || u.keywords || []; const r = own.length ? [...new Set([...own, ...src])] : src; return U_B.sc && U_B.sc.boarding ? r.filter(k => k !== 'FLY') : r; };   // Boarding Actions (Flying): los modelos pierden FLY y no pueden volar
const isChar = m => modelKw(m).includes('CHARACTER');
const isMV = m => { const k = modelKw(m); return k.includes('MONSTER') || k.includes('VEHICLE'); };
// Apéndice: fuerza inicial y media fuerza
function strengthState(u) {
  const S = u.startingStrength, a = alive(u);
  if (S === 1) {
    const m = a[0]; if (!m) return { atHalf: false, belowHalf: false, belowStart: true };
    const W = m.prof.W, w = m.wounds;
    return { atHalf: W % 2 === 0 && w === W / 2, belowHalf: w < W / 2, belowStart: w < W };
  }
  const n = a.length; // Unidad adjunta: cuenta modelos restantes (el CAPITÁN suelto cuenta como 1 de 6, etc.)
  return { atHalf: S % 2 === 0 && n === S / 2, belowHalf: n < S / 2, belowStart: n < S };
}
const atOrBelowHalf = u => { const s = strengthState(u); return s.atHalf || s.belowHalf; };
// 01.06 / 01.07
// Característica efectiva de un modelo: si su unidad puede «ignorar modificadores a sus características» (flags.ignoreAllMods), se descartan los modificadores que la empeoran (Ld sube = peor; el resto, baja = peor) y se usa el valor de la hoja de datos
const cstat = (m, stat) => { const live = m.prof[stat]; const f = m.unit && m.unit.flags; if (f && f.ignoreAllMods && m.base0 && m.base0[stat] != null && live != null && typeof live === 'number') { const b = m.base0[stat]; if (stat === 'Ld' ? live > b : live < b) return b; } return live; };
function leadershipRoll(u, dice) {
  const hs = bsHooks.filter(h => h.ld && h.game.units.includes(u)); const roll = dice.twoD6() + hs.reduce((s, h) => s + (h.ld(u) || 0), 0), lds = alive(u).map(m => cstat(m, 'Ld')).filter(x => x != null);
  let r = { roll, success: lds.some(l => roll >= l) };
  if (!r.success && u.flags && u.flags.rrLeadership) { const hs2 = hs.reduce((s, h) => s + (h.ld(u) || 0), 0), r2 = dice.twoD6() + hs2; r = { roll: r2, success: lds.some(l => r2 >= l), rerolled: roll }; }   // Fiery Faith: repetir la tirada de Liderazgo fallida
  return r;
}
const bsHooks = [];   // reglas de ejército: { game, mod(u) → número, after(u, r) } (Shadow of Chaos...)
function battleShockRoll(u, dice, extra = 0) {
  if (u.flags && u.flags.bsAuto) return { roll: 12, success: true, auto: true };   // Hagiomnifex: Sermon of Intolerance
  const hs = bsHooks.filter(h => h.game.units.includes(u));
  const ign = !!(u.flags && u.flags.ignoreAllMods), adj = v => ign && v < 0 ? 0 : v;   // Machine Superiority: se ignoran los modificadores que perjudican a la tirada
  let roll = dice.twoD6() + adj(extra); roll += adj(hs.reduce((s, h) => s + (h.mod ? h.mod(u) || 0 : 0), 0));
  const lds = alive(u).map(m => cstat(m, 'Ld')).filter(x => x != null); let r = { roll, success: lds.some(l => roll >= l) };
  if (!r.success && u.flags && u.flags.rrLeadership) { const roll2 = dice.twoD6() + adj(extra) + adj(hs.reduce((s, h) => s + (h.mod ? h.mod(u) || 0 : 0), 0)); r = { roll: roll2, success: lds.some(l => roll2 >= l), rerolled: roll }; }   // Fiery Faith
  if (!r.success) { u.battleShocked = true; } // 01.07: la unidad y cada modelo quedan en battle-shock
  for (const h of hs) if (h.after) h.after(u, r);
  return r;
}
// Característica OC: battle-shock la modifica a '-'
const ocHalvers = [];   // Chitinous Horrors: fn(unit) → true si el Objective Control de sus modelos se reduce a la mitad (se redondea hacia arriba)
const ocOf = m => { if (m.unit.battleShocked) { if (m.unit.flags && m.unit.flags.bsOCHalf) return Math.max(0, Math.ceil(cstat(m, 'OC') / 2)); const bs = m.unit.flags && m.unit.flags.bsOC; if (bs == null) return null; const live = cstat(m, 'OC'), b0 = m.base0 && typeof m.base0.OC === 'number' ? m.base0.OC : null; const bonus = b0 == null || typeof live !== 'number' ? 0 : Math.max(0, live - b0); return bs + bonus; } if (m.unit.flags && m.unit.flags.ocFn && m.unit.flags.ocFn() === 0) return 0; const v = cstat(m, 'OC') + (m.unit.flags && m.unit.flags.ocBonusFn ? m.unit.flags.ocBonusFn(m) : 0) + (m.mods && m.mods.ocBonusFn ? m.mods.ocBonusFn(m) : 0); return Math.max(0, ocHalvers.some(f => f(m.unit)) ? Math.ceil(v / 2) : v); };
// 03.03 Coherencia: unidad de >1 modelo en campo.
function inCoherency(u) {
  const a = alive(u).filter(m => m.onBattlefield);
  if (a.length < 2) return true;
  if (!a.every(m => a.some(o => o !== m && G.within(m, o, 2, 5)) && a.every(o => o === m || G.within(m, o, 9, 5)))) return false;
  const seen = new Set([a[0]]), q = [a[0]];                                   // FAQ 03.03: una única agrupación contigua (no varios grupos)
  while (q.length) { const c = q.pop(); for (const o of a) if (!seen.has(o) && G.within(c, o, 2, 5)) { seen.add(o); q.push(o); } }
  return seen.size === a.length;
}
// 03.04 Engagement: 2" horizontal, 5" vertical
const engagedModels = (m, enemyUnits) => enemyUnits.flatMap(e => alive(e)).filter(o => o.onBattlefield && G.within(m, o, 2, 5));
const U_B = { sc: null };   // escenario activo (Boarding Actions: Walls/Hatchways)
function enemiesEngagedWith(u, allUnits) {
  const out = new Set();
  for (const e of allUnits) {
    if (e.owner === u.owner || e.location !== 'battlefield') continue;
    if (alive(u).some(m => alive(e).some(o => G.within(m, o, 2, 5) && !(U_B.sc && U_B.sc.boarding && require('./boarding').blocks([m.x, m.y], [o.x, o.y], U_B.sc)) || (U_B.sc && U_B.sc.boarding && require('./boarding').engagedThrough(m, o, U_B.sc))))) out.add(e);
  }
  return [...out];
}
const isEngaged = (u, all) => u.location === 'battlefield' && enemiesEngagedWith(u, all).length > 0;
// 03.03 Recuperar coherencia: el jugador retira modelos uno a uno (destruidos sin disparar reglas de destrucción)
function regainCoherency(u, choose) {
  const removed = [];
  while (!inCoherency(u)) {
    const m = choose ? choose(alive(u)) : alive(u)[alive(u).length - 1];
    m.destroyed = true; m.silent = true; m.onBattlefield = false; removed.push(m);
  }
  return removed;
}
module.exports = { modelKw, setBoardingScenario: s => { U_B.sc = s; require('./geom').hooks.sc = s && s.boarding ? s : null; }, cstat, ocHalvers, resetIds: n => { _id = n || 1; }, mkModel, mkUnit, alive, unitKeywords, unitHas, isChar, isMV, strengthState, atOrBelowHalf, leadershipRoll, battleShockRoll, bsHooks, ocOf, inCoherency, enemiesEngagedWith, isEngaged, regainCoherency, engagedModels };
