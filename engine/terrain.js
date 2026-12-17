'use strict';
const U = require('./unit'); const G = require('./geom');
// 13 Terreno, visibilidad (06.01, 13.07-13.11), 22.05 fuego en picado, 14 objetivos.
// Escenario: {areas:[{id,poly:[[x,y]..],features:[{id,category:'exposed'|'light'|'dense',poly,height,openings:[{a:[x,y],b:[x,y],zmin,zmax}]}]}], objectives:[{id,x,y,areaId?,secured:null}]}
const MM = 0.0393701;
function pip(p, poly) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > p[1]) !== (yj > p[1]) && p[0] < (xj - xi) * (p[1] - yi) / (yj - yi) + xi) c = !c; } return c; }
function segSeg(p, q, a, b) { const d = (q[0] - p[0]) * (b[1] - a[1]) - (q[1] - p[1]) * (b[0] - a[0]); if (!d) return null; const t = ((a[0] - p[0]) * (b[1] - a[1]) - (a[1] - p[1]) * (b[0] - a[0])) / d, u = ((a[0] - p[0]) * (q[1] - p[1]) - (a[1] - p[1]) * (q[0] - p[0])) / d; return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? t : null; }
// parámetros t en [0,1] donde el segmento p->q entra/sale del polígono
function polyCross(p, q, poly) { const ts = []; for (let i = 0; i < poly.length; i++) { const t = segSeg(p, q, poly[i], poly[(i + 1) % poly.length]); if (t !== null) ts.push(t); } return ts.sort((a, b) => a - b); }
const polysOf = area => area.polys || [area.poly];
// 01.04.01: un modelo está «within» si cualquier parte de su peana lo está → centro dentro del polígono, o la peana (cápsula) toca algún lado del polígono.
const inPoly = (m, poly) => { if (pip([m.x, m.y], poly)) return true; const r = m.r || 0, ex = (m.len || 0) / 2 + r; let mnx = 1e9, mxx = -1e9, mny = 1e9, mxy = -1e9; for (const [x, y] of poly) { if (x < mnx) mnx = x; if (x > mxx) mxx = x; if (y < mny) mny = y; if (y > mxy) mxy = y; }
  if (m.x < mnx - ex || m.x > mxx + ex || m.y < mny - ex || m.y > mxy + ex) return false; const [a, b] = G.segPts ? G.segPts(m) : [[m.x, m.y], [m.x, m.y]];
  for (let i = 0; i < poly.length; i++) if (G.segSeg(a, b, poly[i], poly[(i + 1) % poly.length]) <= r + 1e-9) return true; return false; };
const inArea = (m, area) => polysOf(area).some(p => inPoly(m, p));
const areaOf = (m, sc) => sc.areas.filter(a => inArea(m, a));
function samples(m) {
  const h = m.h || 1, z = m.z || 0, pts = [];
  for (const f of [0.1, 0.4, 0.7, 0.95]) pts.push([m.x, m.y, z + h * f]);
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) pts.push([m.x + dx * m.r, m.y + dy * m.r, z + h * 0.5]);
  return pts;
}
function cylBlock(p, q, c) { // rayo 3D p->q contra cilindro vertical de modelo c
  const dx = q[0] - p[0], dy = q[1] - p[1], L = dx * dx + dy * dy; if (!L) return false;
  for (let k = 0; k <= 20; k++) { const t = k / 20, x = p[0] + dx * t, y = p[1] + dy * t, z = p[2] + (q[2] - p[2]) * t; if (Math.hypot(x - c.x, y - c.y) <= c.r && z >= (c.z || 0) && z <= (c.z || 0) + (c.h || 0)) return true; }
  return false;
}
// ¿Bloquea el terreno el rayo? Dense = Solid (13.11): el nivel del suelo hasta 3" bloquea aun con huecos cerrados; por encima, solo bloquea la parte que existe (altura) salvo aperturas.
function terrainBlocks(p, q, sc, ignoreFeatures = new Set()) {
  if (sc && (sc.walls || sc.hatchways) && require('./boarding').blocks(p, q, sc)) return true;   // Boarding Actions: Walls y Hatchways cerrados bloquean la visibilidad
  for (const ar of sc.areas) for (const f of ar.features) {
    if (ignoreFeatures.has(f.id) || f.category === 'exposed') continue; // exposed: sin efecto en visibilidad por LOS (solo cover)
    const ts = polyCross([p[0], p[1]], [q[0], q[1]], f.poly); if (!ts.length) continue;
    const inside = pip([p[0], p[1]], f.poly); const segs = [];
    let cur = inside ? 0 : null; for (const t of ts) { if (cur === null) cur = t; else { segs.push([cur, t]); cur = null; } } if (cur !== null) segs.push([cur, 1]);
    for (const [t0, t1] of segs) {
      for (const k of [0.25, 0.5, 0.75]) {
        const t = t0 + (t1 - t0) * k, z = p[2] + (q[2] - p[2]) * t;
        if (f.category === 'light') continue; // light no bloquea LOS directamente (da cover / obscuring)
        if (f.height == null) continue;       // altura aún sin medir (pendiente de los modelos 3D del kit): no se inventa

        if (z <= Math.min(f.height, 3)) return true; // Solid 3"
        if (z < f.height) { const x = p[0] + (q[0] - p[0]) * t, y = p[1] + (q[1] - p[1]) * t; if (!(f.openings || []).some(o => z >= o.zmin && z <= o.zmax && Math.hypot(x - (o.a[0] + o.b[0]) / 2, y - (o.a[1] + o.b[1]) / 2) <= Math.hypot(o.a[0] - o.b[0], o.a[1] - o.b[1]) / 2 + 0.01)) return true; }
      }
    }
  }
  return false;
}
// Rayos despejados entre dos modelos (ignorando modelos de sus propias unidades, 06.01)
function clearRays(A, B, sc, others) {
  const out = [];
  for (const p of samples(A)) for (const q of samples(B)) {
    if (terrainBlocks(p, q, sc)) continue;
    if (others.some(c => (sc && sc.boarding ? c !== A : c.unit !== A.unit) && c.unit !== B.unit && !c.destroyed && cylBlock(p, q, c))) continue;   // Boarding Actions: también bloquean los modelos de la propia unidad observadora
    out.push([p, q]);
  }
  return out;
}
function crossesObscuring(p, q, sc, A, B) {
  for (const ar of sc.areas) {
    if (!ar.features.some(f => f.category === 'light' || f.category === 'dense')) continue;
    if (inArea(A, ar) || inArea(B, ar)) continue; // se excluyen las áreas donde está uno de los dos
    if (polysOf(ar).some(pl => polyCross([p[0], p[1]], [q[0], q[1]], pl).length || pip([p[0], p[1]], pl))) return true;
  }
  return false;
}
const isHidden = (m, sc, turnInfo) => {
  if (m.unit && m.unit.flags && m.unit.flags.cannotBeHidden) return false;   // Burna Bomb
  if (!(U.modelKw(m).some(k => ['INFANTRY', 'BEASTS', 'SWARM'].includes(k)) || (m.unit && U.unitHas(m.unit, 'INFANTRY') && false))) return false;
  const ar = areaOf(m, sc).filter(a => a.features.some(f => f.category === 'dense' || f.category === 'light')); if (!ar.length) return false;   // errata 13.09: light/dense
  const f = m.unit.flags; return !(f.rangedAttackedTurn === turnInfo.turn || f.rangedAttackedTurn === turnInfo.prevTurn); // 13.09
};
const detection = m => m.mods.detectionRange ?? 15;
// Priority Target Identified: +3" de rango de detección a unidades enemigas dentro de un elemento de terreno identificado (game.identifiedTerrain → env.turnInfo.identified)
const idBonus = (B, env) => { const it = env && env.turnInfo && env.turnInfo.identified; return it && B.unit && B.unit.owner !== it.owner && it.areas.some(ar => inArea(B, ar)) ? 3 : 0; };
// Estratagemas «while a visible enemy unit is within D" of your unit, that unit has +N" detection range» (Close-Range Detection): se evalúa dinámicamente en cada comprobación de visibilidad
const condBonus = (B, env) => { const cs = env && env.condDet; if (!cs || !cs.length || !B.unit) return 0; const env2 = Object.assign({}, env, { condDet: null }); let n = 0;
  for (const c of cs) { if (B.unit.owner === c.player || !U.alive(c.src).length) continue; if (U.alive(B.unit).some(b => U.alive(c.src).some(a => G.hdist(a, b) <= c.d + 1e-9 && visible(a, b, env2)))) n += c.n; } return n; };
// 13.11.01 Gone to ground: oculto + no totalmente visible por terreno denso intermedio (+ sin ataques a distancia, ya incluido en isHidden) → −3" al detection range
function goneToGround(A, B, sc) {
  const nonDense = new Set(); for (const ar of sc.areas) for (const f of ar.features) if (f.category !== 'dense') nonDense.add(f.id);
  const ps = samples(A), qs = samples(B);
  return !qs.every(q => ps.some(p => !terrainBlocks(p, q, sc, nonDense)));
}
// 06.01 visibilidad modelo->modelo. observador A, observado B. ctx: {scenario, allModels, turnInfo}
function visible(A, B, env) {
  if (env.ignoreVis) env = Object.assign({}, env, { allModels: env.allModels.filter(c => !env.ignoreVis(A, c)) });   // BA Get Down!
  const sc = env.scenario;
  if (B.unit && U.unitHas(B.unit, 'LONE OPERATIVE') && !(B.unit.attached) && !(B.unit.flags && B.unit.flags.noLoneOp)) { const d = B.unit.loneRange ?? 12; if (G.hdist(A, B) > d) return false; }
  if (isHidden(B, sc, env.turnInfo) && G.hdist(A, B) > detection(B) + idBonus(B, env) + condBonus(B, env) - (goneToGround(A, B, sc) ? 3 : 0)) return false; // 13.09 / 13.11.01
  const rays = clearRays(A, B, sc, env.allModels); if (!rays.length) return false;
  return rays.some(([p, q]) => !crossesObscuring(p, q, sc, A, B)); // 13.10
}
function modelFullyVisible(A, B, env) { // solo B se interpone: cada punto del lado visible lo ve algún punto de A
  const sc = env.scenario; const ps = samples(A), qs = samples(B);
  return qs.every(q => ps.some(p => !terrainBlocks(p, q, sc) && !env.allModels.some(c => (sc.boarding ? c !== A : c.unit !== A.unit) && c.unit !== B.unit && !c.destroyed && cylBlock(p, q, c)) && !crossesObscuring(p, q, sc, A, B)));
}
// Reinforced Cover / Tidewall Cover: B no es totalmente visible para A "por culpa de" las FORTIFICATIONS indicadas (solo cuentan ellas como obstáculo)
function fortBlocked(A, B, forts) { if (!forts || !forts.length) return false; const ps = samples(A), qs = samples(B); return qs.some(q => ps.every(p => forts.some(c => c.unit !== A.unit && c.unit !== B.unit && !c.destroyed && cylBlock(p, q, c)))); }
const unitVisible = (A, Bu, env) => U.alive(Bu).some(b => visible(A, b, env));
const unitFullyVisible = (A, Bu, env) => U.alive(Bu).every(b => modelFullyVisible(A, b, env));
// 13.08 Benefit of cover (ataque a distancia de modelo A a unidad objetivo)
function hasCover(A, Tu, env, extra = {}) {
  if (extra.noCover) return false; // regla que impide la cobertura por otra causa (no es [IGNORES COVER])
  // v1.7 «friendly … units more than 12" from that enemy unit have Stealth until that unit has shot» (Skitarii Hunter Cohort, Recon Element, Shadow Legion, shrouded: Prince of Darkness, Glamour of Tzeentch, Foul Spores)
  const farStealth = !!(Tu.flags && Tu.flags.stealthFar && A && A.unit && U.alive(A.unit).length && U.alive(A.unit).every(a => U.alive(Tu).every(t => G.hdist(a, t) > 12 + 1e-9)));
  const stealthy = U.alive(Tu).length && U.alive(Tu).every(m => U.modelKw(m).includes('STEALTH') || Tu.stealthAll || farStealth);   // 24.33: TODOS los modelos de la unidad tienen la habilidad (un líder sin Stealth la anula)
  if (extra.ignoresCover && !stealthy) return false; // [IGNORES COVER] 24.18 (errata v1.7, 9-dic-2026): si la unidad tiene Stealth, [IGNORES COVER] no tiene efecto
  if (extra.forcedCover) return true; // indirecto, Smokescreen
  if (stealthy) return true;
  return U.alive(Tu).every(m => (U.modelKw(m).some(k => ['INFANTRY', 'BEASTS', 'SWARM'].includes(k)) && areaOf(m, env.scenario).length > 0) || !modelFullyVisible(A, m, env) || fortBlocked(A, m, extra.fortModels));
}
// 22.05 Plunging fire: mejora BS en 1
function plunging(A, Tu, env) {
  if (U.unitHas(A.unit, 'AIRCRAFT') || U.unitHas(Tu, 'AIRCRAFT')) return false; // 23.03
  const ground = U.alive(Tu).some(m => (m.z || 0) <= 0.05); if (!ground) return false;   // «models on ground level»
  const onHigh = (A.mods.terrainSectionHeight || 0) >= 3 || (A.z || 0) >= 3 - 1e-9;   // 22.05: el atacante está sobre una sección de terreno de 3" o más de altura (su peana está a esa altura)
  const towering = U.modelKw(A).includes('TOWERING') && U.alive(Tu).some(m => G.hdist(A, m) <= 12);
  return onHigh || towering;
}
// 14 Objetivos
function inRange(m, o, sc) { // terreno: dentro del área; marcador: 3" horiz y 5" vert del marcador (40 mm de diámetro)
  if (o.areaId) { const ar = sc.areas.find(a => a.id === o.areaId); return inArea(m, ar); }   // 14.02 + 01.04.01: «within that terrain area» = cualquier parte de la peana
  const mk = { x: o.x, y: o.y, z: 0, h: 0, r: 20 * MM, len: 0, rot: 0 };
  return G.hdist(m, mk) <= (sc && sc.boarding ? 1 : 3) && G.vdist(m, mk) <= 5;   // Boarding Actions (Objective Markers): dentro de rango = a 1" horizontal del marcador
}
function controlLevels(o, units, sc) {
  const lv = [0, 0]; const ctl = [new Set(), new Set()];
  for (const u of units) { if (u.location !== 'battlefield') continue; for (const m of U.alive(u)) { if (!m.onBattlefield || !inRange(m, o, sc)) continue; const oc = U.ocOf(m); if (oc != null && oc >= 1) { lv[u.owner] += oc; ctl[u.owner].add(u); } } }
  if (o.locBoost && o.locBoost.n > lv[o.locBoost.owner]) lv[o.locBoost.owner] = o.locBoost.n;   // Hero's Tread: Level of Control 5 (salvo que sea mayor)
  return { lv, ctl };
}
// 14.02/14.03: a final de cada fase y turno
function updateControl(o, units, sc) {
  let { lv, ctl } = controlLevels(o, units, sc);
  if (o.locBoost && lv[1 - o.locBoost.owner] > lv[o.locBoost.owner]) { delete o.locBoost; ({ lv, ctl } = controlLevels(o, units, sc)); }   // Hero's Tread: termina cuando el nivel del rival es mayor al final de una fase
  if (o.secureHold && o.secured === o.secureHold.owner && o.secureHold.valid(o)) { o.controller = o.secured; o.controlling = [...ctl[o.secured]]; return o; }   // Infestation / Horrifying Form (BA): sigue Secured y bajo control de su dueño mientras dure el efecto
  if (o.securedTurn != null) { o.controller = o.securedTurn; o.controlling = [...ctl[o.securedTurn]]; return o; }   // A Deadly Prize: bajo tu control hasta que el rival lo controle al inicio o al final de un turno (lo comprueba armyrules)
  if (o.corrupted != null) {   // Corrupt Realspace: sigue bajo control salvo que el rival lo controle al inicio/final de un turno (solo se comprueba entonces)
    const opp = 1 - o.corrupted;
    if (o.corruptCheck && lv[opp] > lv[o.corrupted]) { o.corrupted = null; }
    else { o.controller = o.corrupted; o.controlling = [...ctl[o.corrupted]]; return o; } }
  if (lv[0] > lv[1]) o.controller = 0; else if (lv[1] > lv[0]) o.controller = 1;
  else if (o.secured != null) { /* sigue asegurado */ } else o.controller = null;
  // asegurado: solo se pierde cuando el nivel del oponente es mayor al final de una fase
  if (o.secured != null && (!(sc && sc.boarding) || o._turnEval) && lv[1 - o.secured] > lv[o.secured]) {   // Boarding Actions: solo se pierde al inicio o final de un turno
     o.secured = null; o.controller = lv[0] > lv[1] ? 0 : 1; }
  else if (o.secured != null) o.controller = o.secured;
  o.controlling = [...(o.controller != null ? ctl[o.controller] : [])]; return o;
}
// Roof Access / Trench Line / Skyshield: un modelo sobre una FORTIFICATION (z > 0 dentro de su huella) solo puede estar ahí si es amigo y la fortificación lo permite
function perchError(m, units) {
  if ((m.z || 0) <= 0.05) return null;
  for (const f of units) { if (f.location !== 'battlefield' || !U.unitHas(f, 'FORTIFICATION')) continue;
    for (const fm of U.alive(f)) { if (G.hdist(m, fm) > 0) continue; const top = (fm.z || 0) + (fm.h || 0); if ((m.z || 0) < (fm.z || 0) + 0.05 || (m.z || 0) > top + 0.5) continue;
      const tx = ((f.sheet && f.sheet.rules && f.sheet.rules.abilities) || []).map(a => String(a.text || '')).find(x => /can be set up or end any type of move on (?:top of|the ramps or platform)/i.test(x));
      const okOwner = f.owner === m.unit.owner, okInf = tx && /friendly infantry models\b/i.test(tx) && (U.modelKw(m).includes('INFANTRY') || U.unitKeywords(m.unit).has('INFANTRY')), okFly = tx && /units that can fly/i.test(tx) && U.unitHas(m.unit, 'FLY'), okAny = tx && /any friendly model can be set up or end any type of move on the ramps or platform/i.test(tx);
      if (!(tx && okOwner && (okInf || okFly || okAny))) return `${m.unit.name}: no puede estar sobre ${f.name} (solo ${tx ? 'los modelos que su habilidad permite' : 'ninguno'} pueden colocarse o terminar un movimiento encima).`; } }
  return null;
}
// Fortificación sobre cuya plataforma/techo está el modelo (z > 0 dentro de su huella), o null
function perchedOn(m, units) {
  if ((m.z || 0) <= 0.05) return null;
  for (const f of units) { if (f.location !== 'battlefield' || !U.unitHas(f, 'FORTIFICATION')) continue;
    for (const fm of U.alive(f)) { if (G.hdist(m, fm) > 0) continue; const top = (fm.z || 0) + (fm.h || 0); if ((m.z || 0) < (fm.z || 0) + 0.05 || (m.z || 0) > top + 0.5) continue; return f; } }
  return null;
}
module.exports = { perchedOn, perchError, fortBlocked, pip, areaOf, inArea, samples, terrainBlocks, visible, modelFullyVisible, unitVisible, unitFullyVisible, hasCover, plunging, controlLevels, updateControl, inRange, isHidden };
