'use strict';
const U = require('./unit'), G = require('./geom'), T = require('./terrain');
// 03 Movimiento. plan = { models: [{id, path:[[x,y],...] (puntos tras el inicial), rot, z, vert (distancia vertical sumada)}] }
const BF = { w: 60, h: 44 }; // por defecto; el escenario puede sobrescribir (sc.board)
function segDist(a, b) { return Math.hypot(b[0] - a[0], b[1] - a[1]); }
function ptSeg(p, a, b) { const ab = [b[0] - a[0], b[1] - a[1]], L = ab[0] ** 2 + ab[1] ** 2; let t = L ? ((p[0] - a[0]) * ab[0] + (p[1] - a[1]) * ab[1]) / L : 0; t = Math.max(0, Math.min(1, t)); return Math.hypot(p[0] - (a[0] + ab[0] * t), p[1] - (a[1] + ab[1] * t)); }
const keyIn = (m, ks) => U.modelKw(m).some(k => ks.includes(k));   // las palabras clave de la hoja de datos pertenecen a cada modelo (02.05.01)
// Distancia total (03.01): suma de líneas rectas medida desde el mismo punto de la peana, + vertical
function pathLen(m, mv) { let p = [m.x, m.y], d = mv.noVertCheck ? (mv.vert || 0) : Math.max(mv.vert || 0, Math.abs((mv.z ?? m.z ?? 0) - (m.z || 0))); for (const q of mv.path || []) { d += segDist(p, q); p = q; } return d; }   // 13.06: se suma la distancia subida y bajada; como mínimo el cambio de altura real
function endPos(m, mv) { const p = (mv.path && mv.path.length) ? mv.path[mv.path.length - 1] : [m.x, m.y]; return { x: p[0], y: p[1], z: mv.z ?? m.z, rot: mv.rot ?? m.rot }; }
function clone(m) { return { x: m.x, y: m.y, z: m.z, rot: m.rot }; }
/** Valida y (si ok) aplica un movimiento. spec:
 *  maxFor(model) -> distancia máxima; passEnemy(model) -> bool; passMV(model) -> bool; fly(model)->bool; mustMove (no)
 *  while(modelsAfter) -> string|null ; after(env) -> string|null ; board
 */
function tryMove(game, unit, plan, spec) {
  const env = game.env(), sc = game.scenario, B = sc.board || BF; const saved = new Map();
  const mvs = new Map((plan.models || []).map(x => [x.id, x]));
  const enemies = game.units.filter(u => u.owner !== unit.owner && u.location === 'battlefield');
  const friends = (game.scenario && game.scenario.boarding) ? game.units.filter(u => u !== unit && u.owner === unit.owner && u.location === 'battlefield') : [];
  const errs = []; let tall = false; const thruEnemy = new Set();
  for (const m of U.alive(unit)) saved.set(m.id, clone(m));
  const restore = () => { for (const m of U.alive(unit)) Object.assign(m, saved.get(m.id)); };
  for (const m of U.alive(unit)) {
    const mv = mvs.get(m.id); if (!mv) continue;
    const max = spec.maxFor ? spec.maxFor(m) : Infinity, d = pathLen(m, (spec.ignoreVert || (unit.flags && unit.flags.ignoreVert)) ? { ...mv, vert: 0, noVertCheck: true } : mv);
    if (d > max + 1e-6) errs.push(`El modelo ${m.id} se mueve ${d.toFixed(2)}" (máx. ${max}")`);
    if (sc.boarding && unit.flags.baGhostMove && d > 6 + 1e-6) { const BAm = require('./boarding'); let pp = [m.x, m.y]; for (const q of mv.path || []) { if (BAm.blocks(pp, q, sc)) { errs.push(`El modelo ${m.id} atraviesa un Wall o Hatchway cerrado: ningún modelo puede moverse más de 6"`); break; } pp = q; } }
    // recorrido: no atravesar peanas enemigas (salvo excepción), ni la frontera del campo
    let p = [m.x, m.y]; const flying = spec.fly && spec.fly(m);
    for (const q of mv.path || []) {
      if (q[0] - m.r < 0 || q[1] - m.r < 0 || q[0] + m.r > B.w || q[1] + m.r > B.h) errs.push(`El modelo ${m.id} cruza el borde del campo`);
      for (const e of enemies) for (const em of U.alive(e)) {
        if (!em.onBattlefield) continue;
        const mtm = unit.flags.mtm; const mtmOk = mtm && mtm.models && (!mtm.types || mtm.types.includes(spec.moveType)) && !(mtm.excl || []).some(k => keyIn(em, [k]) || U.unitHas(em.unit, k)) && (!mtm.ltT || (em.prof.T < m.prof.T));   // ltT: BA Comin’ Through (solo enemigos con Resistencia inferior)
        const pass = flying || spec.passAllModels || mtmOk || (m.mods.moveOverNonTitanic && ['normal', 'advance', 'fallback'].includes(spec.moveType) && !keyIn(em, ['TITANIC'])) || ((m.mods.moveThroughAll && ['normal', 'advance', 'fallback'].includes(spec.moveType)) || (m.mods.moveThroughAllC && ['normal', 'advance', 'fallback', 'charge'].includes(spec.moveType))) || (spec.moveType === 'charge' && m.mods.chargeThroughNonMV && !keyIn(em, ['MONSTER', 'VEHICLE'])) || (spec.passEnemyModel && spec.passEnemyModel(em)) || (spec.passEnemy && spec.passEnemy(m)) || (keyIn(m, ['MONSTER', 'VEHICLE']) && spec.passMV !== false && spec.passMVEnemies && !keyIn(em, ['MONSTER', 'VEHICLE']));
        const air = U.unitHas(em.unit, 'AIRCRAFT'); // 23.02: se puede mover a través de AIRCRAFT
        if (pass || air) continue;
        if (unit.flags.baPassModels && unit.flags.baPassModels(m, em, spec.moveType)) { if (ptSeg([em.x, em.y], p, q) < m.r + em.r - 1e-6) thruEnemy.add(m.id + ':' + em.id); continue; }
        if (ptSeg([em.x, em.y], p, q) < m.r + em.r - 1e-6) errs.push(`El modelo ${m.id} atraviesa un modelo enemigo`);
      }
      if (sc.boarding && !flying) for (const fu of friends) for (const fm of U.alive(fu)) {   // Boarding Actions: «Walls, closed Hatchways and other models are considered impassable»
        if (!fm.onBattlefield || (unit.flags.baPassModels && unit.flags.baPassModels(m, fm, spec.moveType))) continue;
        if (ptSeg([fm.x, fm.y], p, q) < m.r + fm.r - 1e-6) errs.push(`El modelo ${m.id} atraviesa un modelo amigo (Boarding Actions: los demás modelos son infranqueables)`);
      }
      if (sc.boarding) { const be = require('./boarding').moveError(m, p, q, sc); if (be) errs.push(be); }   // Boarding Actions: Walls y Hatchways
      // 13.06 terreno denso
      for (const ar of sc.areas) for (const f of ar.features) if (f.category === 'dense') {
        const crosses = T.pip(p, f.poly) || T.pip(q, f.poly) || (f.poly.some((v, i) => { const w = f.poly[(i + 1) % f.poly.length]; return segInter(p, q, v, w); }));
        if (!crosses) continue;
        const mtmT = unit.flags.mtm && (!unit.flags.mtm.types || unit.flags.mtm.types.includes(spec.moveType)) && (unit.flags.mtm.terrain === true || (unit.flags.mtm.terrain && f.height <= unit.flags.mtm.terrain));
        const ok = flying || spec.passTerrain || unit.flags.moveThrough || mtmT || ((['normal', 'advance', 'fallback'].includes(spec.moveType) || (spec.moveType === 'charge' && m.mods.moveThroughAllC)) && (m.mods.moveThroughAll || m.mods.moveThroughAllC || (m.mods.moveOver4 && f.height <= 4))) || keyIn(m, ['INFANTRY', 'BEASTS', 'SWARM', 'MOBILE']) || f.height <= 2 || (mv.vert || 0) > 0 || (m.mods.superHeavy && f.height <= 4) || (m.mods.superHeavy && m.mods.shTall && (tall = true)) || (unit.flags.mtm && unit.flags.mtm.tallRisk && (!unit.flags.mtm.types || unit.flags.mtm.types.includes(spec.moveType)) && (tall = true));   // Untrammelled Ferocity: terreno de más de 4" con D6 al terminar
        if (!ok) errs.push(`El modelo ${m.id} no puede atravesar terreno denso (altura ${f.height}")`);
      }
      p = q;
    }
  }
  // aplicar posiciones
  for (const m of U.alive(unit)) { const mv = mvs.get(m.id); if (mv) { if (m.movedTurn !== game.turn) { m.movedTurn = game.turn; m.movedDist = 0; } m.movedDist += pathLen(m, (spec.ignoreVert || (unit.flags && unit.flags.ignoreVert)) ? { ...mv, vert: 0, noVertCheck: true } : mv); Object.assign(m, endPos(m, mv)); } }
  // 03.01 fin del movimiento
  if (unit.location === 'battlefield' && !U.inCoherency(unit)) errs.push('La unidad no está en coherencia');
  if (unit.location === 'battlefield') for (const mm of U.alive(unit)) { const pe = require('./terrain').perchError(mm, game.units); if (pe) { errs.push(pe); break; } }   // Roof Access / Trench Line / Skyshield
  // no solapar peanas con otros modelos
  const all = game.units.flatMap(u => u.location === 'battlefield' ? U.alive(u) : []);
  for (const m of U.alive(unit)) for (const o of all) if (o !== m && G.sdist(m, o) < -1e-6 && G.vdist(m, o) <= 0 && !U.unitHas(o.unit, 'AIRCRAFT')) { errs.push(`Los modelos ${m.id} y ${o.id} se solapan`); break; }
  if (spec.while) { const e = spec.while(saved); if (e) errs.push(e); }
  if (spec.after) { const e = spec.after(saved); if (e) errs.push(e); }
  if (errs.length) { restore(); return { ok: false, errors: [...new Set(errs)] }; }
  if (tall) unit.flags.shTallCrossed = true;
  unit.flags.baThruEnemy = new Set([...thruEnemy].map(x => x.split(':')[0])).size;   // modelos propios que atravesaron modelos enemigos
  return { ok: true, saved };
}
function segInter(a, b, c, d) { const o = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); return ((o(a, b, c) > 0) !== (o(a, b, d) > 0)) && ((o(c, d, a) > 0) !== (o(c, d, b) > 0)); }
module.exports = { tryMove, pathLen, endPos, BF };
