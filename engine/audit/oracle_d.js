'use strict';
// Oráculo D — terreno, visibilidad y cobertura (reglas 06.01, 13.07–13.11, 01.04.01, 22.05).
// Independiente del motor: construye situaciones cuya respuesta se deduce SOLO del texto literal de las reglas
// (docs/literal/core_rules_11e.txt) con geometría propia, y compara con terrain.js. Uso: node audit/oracle_d.js <semilla> <ensayos>
const path = require('path'), E = path.join(__dirname, '..');
const T = require(path.join(E, 'terrain')), R = require(path.join(E, 'roster')), U = require(path.join(E, 'unit'));
const seed = +(process.argv[2] || 1), N = +(process.argv[3] || 300);
let s = seed >>> 0; const rnd = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const ur = (a, b) => a + (b - a) * rnd();
const db = R.loadDB(); const viol = {}; let checks = 0;
const bad = (id, msg) => { (viol[id] ||= []).push(msg); };
const eq = (id, got, want, msg) => { checks++; if (got !== want) bad(id, `${msg} → motor=${got}, regla=${want}`); };
const TURN = 5;
let uid = 0;
const mk = (name, owner, x, y, o = {}) => {
  const u = R.makeUnit(db, name, { owner, count: o.count || 1 }); u.location = 'battlefield'; u.flags = u.flags || {};
  U.alive(u).forEach((m, i) => { m.x = x + i * 2.5; m.y = y; m.z = o.z || 0; m.h = o.h || 1.7; m.r = o.r || 0.63; m.len = 0; m.rot = 0; m.onBattlefield = true; m.mods = m.mods || {}; m.unit = u; });
  if (o.shot) u.flags.rangedAttackedTurn = TURN; return u;
};
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const area = (id, poly, features) => ({ id, poly, polys: [poly], features });
const feat = (id, category, poly, height, openings = []) => ({ id, category, poly, height, h3d: height, openings });
const env = (sc, ms) => ({ scenario: sc, allModels: ms, turnInfo: { turn: TURN, prevTurn: TURN - 1 } });
const vis = (a, b, sc) => T.visible(U.alive(a)[0], U.alive(b)[0], env(sc, [...U.alive(a), ...U.alive(b)]));
const cov = (a, b, sc, extra) => T.hasCover(U.alive(a)[0], b, env(sc, [...U.alive(a), ...U.alive(b)]), extra || {});
const SC = areas => ({ areas, objectives: [], board: { w: 60, h: 44 } });
const INF = 'INTERCESSOR SQUAD', VEH = 'RHINO';

for (let i = 0; i < N; i++) {
  const y = ur(8, 36), ya = y + ur(-1.5, 1.5);
  // ---------- 13.10 Obscuring: losa a lo ancho del tablero entre A y B (todas las líneas la cruzan)
  { const cat = rnd() < 0.5 ? 'light' : 'dense', slab = area('S', rect(20, 0, 30, 44), [feat('S1', cat, rect(21, 42, 22, 43), 4)]);
    const A = mk(VEH, 0, ur(2, 17), ya), B = mk(VEH, 1, ur(33, 58), y); A.flags.rangedAttackedTurn = TURN;
    eq('D-OBSC', vis(A, B, SC([slab])), false, `obscuring ${cat}: ninguna línea de visión evita el área (A y B fuera, 13.10)`);
    const ex = area('S', rect(20, 0, 30, 44), [feat('S1', 'exposed', rect(21, 42, 22, 43), 4)]);
    eq('D-OBSC-EXP', vis(A, B, SC([ex])), true, 'un área solo con terreno exposed no es obscuring');
    eq('D-OBSC-NONE', vis(A, B, SC([])), true, 'sin terreno, visibles (06.01)');
    const Bin = mk(VEH, 1, ur(22, 28), y); eq('D-OBSC-EXCL', vis(A, Bin, SC([slab])), true, 'B dentro del área: esa área se excluye (13.10)');
    // peana que solo toca el borde del área: «within» = cualquier parte de la peana (01.04.01)
    const Bedge = mk(VEH, 1, 30.3, y, { r: 0.63 }); eq('D-WITHIN-EDGE', T.areaOf(U.alive(Bedge)[0], SC([slab])).length, 1, 'peana que toca el área (centro fuera a 0.3") está within (01.04.01)');
    const Bout = mk(VEH, 1, 30.9, y, { r: 0.63 }); eq('D-WITHIN-OUT', T.areaOf(U.alive(Bout)[0], SC([slab])).length, 0, 'peana a 0.27" del área: no está within');
    eq('D-OBSC-EDGE', vis(A, Bedge, SC([slab])), true, 'peana que toca el área: área excluida → visible'); }
  // ---------- 13.09 Hidden y rango de detección (15")
  { const cat = rnd() < 0.5 ? 'light' : 'dense', ar = area('H', rect(40, 0, 56, 44), [feat('H1', cat, rect(54, 42, 55, 43), 4)]);
    const d = ur(4, 30); if (Math.abs(d - 15) < 0.3 && Math.abs(d - 21) < 0.3) continue;
    const Bx = 40.7 + 0, B = mk(INF, 1, Bx + 1, y), A = mk(VEH, 0, Bx + 1 - 0.63 - d - 0.63, ya); A.flags.rangedAttackedTurn = TURN;
    const dist = Math.hypot((Bx + 1 - 0.63) - (A.models[0].x + 0.63), y - ya); const sc = SC([ar]);
    if (Math.abs(dist - 15) > 0.25) eq('D-HIDDEN', vis(A, B, sc), dist <= 15, `INFANTRY en área con terreno ${cat}: visible solo a ≤15" (dist ${dist.toFixed(2)})`);
    B.flags.rangedAttackedTurn = TURN; eq('D-HIDDEN-SHOT', vis(A, B, sc), true, 'disparó este turno → no hidden (13.09)');
    B.flags.rangedAttackedTurn = TURN - 1; eq('D-HIDDEN-SHOT-PREV', vis(A, B, sc), true, 'disparó el turno anterior → no hidden');
    B.flags.rangedAttackedTurn = TURN - 2; if (Math.abs(dist - 15) > 0.25) eq('D-HIDDEN-OLD', vis(A, B, sc), dist <= 15, 'disparó hace 2 turnos → hidden otra vez');
    B.flags.rangedAttackedTurn = undefined; U.alive(B).forEach(m => { m.mods.detectionRange = 21; }); if (Math.abs(dist - 21) > 0.25) eq('D-DETECT21', vis(A, B, sc), dist <= 21, 'rango de detección 21" (+6)');
    U.alive(B).forEach(m => { m.mods.detectionRange = 12; }); if (Math.abs(dist - 12) > 0.25) eq('D-DETECT12', vis(A, B, sc), dist <= 12, 'rango de detección 12" (−3)');
    const Bv = mk(VEH, 1, Bx + 1, y); eq('D-HIDDEN-VEH', vis(A, Bv, sc), true, 'solo INFANTRY/BEASTS/SWARM pueden estar hidden');
    const exr = SC([area('H', rect(40, 0, 56, 44), [feat('H1', 'exposed', rect(54, 42, 55, 43), 4)])]); eq('D-HIDDEN-EXP', vis(A, B, exr), true, 'área solo con terreno exposed: no hay hidden (errata 13.09)');
    // 13.09: el observador oculto ve normalmente a quien está fuera
    const Ah = mk(INF, 0, Bx + 1, ya); const Bo = mk(VEH, 1, Bx + 1 - 1.26 - d, y); Bo.flags.rangedAttackedTurn = TURN; eq('D-HIDDEN-OBS', vis(Ah, Bo, sc), true, 'un modelo hidden ve a los modelos que no lo están'); }
  // ---------- 13.11.01 Gone to ground: dentro de hidden + oculto por terreno denso intermedio → −3" de detección
  { const wall = feat('W', 'dense', rect(47, 0, 48, 44), 1.0), ar = area('G', rect(44, 0, 56, 44), [wall]);
    const d = ur(5, 22); const B = mk(INF, 1, 52, y), A = mk(VEH, 0, 52 - 0.63 - 0.63 - d, ya); A.flags.rangedAttackedTurn = TURN;
    const dist = Math.hypot((52 - 0.63) - (A.models[0].x + 0.63), y - ya); if (Math.abs(dist - 12) > 0.3 && Math.abs(dist - 15) > 0.3 && dist < 40) {
      const sc = SC([ar]); const Bf = mk(INF, 1, 52, y, { h: 1.7 }); const w2 = SC([area('G', rect(44, 0, 56, 44), [feat('W', 'light', rect(47, 0, 48, 44), 1.0)])]);
      // con muro denso bajo (1") delante: no totalmente visible → gone to ground (−3") → detección 12"
      eq('D-GTG', vis(A, Bf, sc), dist <= 12, `gone to ground: detección 15−3=12" (dist ${dist.toFixed(2)})`);
      // con muro ligero: hidden pero sin gone to ground → 15"
      eq('D-GTG-LIGHT', vis(A, Bf, w2), dist <= 15, 'terreno light no da gone to ground → 15"'); } }
  // ---------- 13.11 Solid: huecos cerrados a ≤3" no dejan trazar línea de visión; por encima de 3" sí
  { const yy = ur(10, 34), op = (zmin, zmax) => [{ a: [47.5, yy - 1.5], b: [47.5, yy + 1.5], zmin, zmax }];
    const mkArea = (opn) => area('SO', rect(40, 0, 56, 44), [feat('SW', 'dense', rect(47, 0, 48, 44), 8, opn)]);
    const A0 = mk(VEH, 0, 43, yy, { h: 1.7 }), B0 = mk(VEH, 1, 52, yy, { h: 1.7 }); A0.flags.rangedAttackedTurn = TURN; B0.flags.rangedAttackedTurn = TURN;
    eq('D-SOLID-LOW', vis(A0, B0, SC([mkArea(op(0.5, 2.5))])), false, 'ventana a ≤3" en terreno dense (Solid): no se ve a través (13.11)');
    eq('D-SOLID-WALL', vis(A0, B0, SC([mkArea([])])), false, 'muro dense alto sin huecos bloquea');
    const A1 = mk(VEH, 0, 43, yy, { z: 4.4, h: 1 }), B1 = mk(VEH, 1, 52, yy, { z: 4.4, h: 1 }); A1.flags.rangedAttackedTurn = TURN; B1.flags.rangedAttackedTurn = TURN;
    eq('D-SOLID-HIGH', vis(A1, B1, SC([mkArea(op(4, 6))])), true, 'ventana a más de 3": la línea de visión se traza con normalidad (13.11)');
    eq('D-SOLID-HIGH-NOOPEN', vis(A1, B1, SC([mkArea([])])), false, 'sin ventana, el muro dense alto sigue bloqueando a esa altura');
    // frontera exacta de 3": un hueco que llega a 2.9" sigue siendo Solid; uno a partir de 3.1" no
    const A3 = mk(VEH, 0, 43, yy, { z: 2.2, h: 0.6 }), B3 = mk(VEH, 1, 52, yy, { z: 2.2, h: 0.6 }); A3.flags.rangedAttackedTurn = TURN; B3.flags.rangedAttackedTurn = TURN;
    eq('D-SOLID-2.5', vis(A3, B3, SC([mkArea(op(2.0, 2.95))])), false, 'hueco que acaba a 2.95" (≤3"): Solid, sin visibilidad');
    const A4 = mk(VEH, 0, 43, yy, { z: 3.2, h: 0.6 }), B4 = mk(VEH, 1, 52, yy, { z: 3.2, h: 0.6 }); A4.flags.rangedAttackedTurn = TURN; B4.flags.rangedAttackedTurn = TURN;
    eq('D-SOLID-3.5', vis(A4, B4, SC([mkArea(op(3.1, 4.0))])), true, 'hueco entre 3.1" y 4" (>3"): visibilidad normal');
    // terreno dense bajo (≤3"): se ve por encima si los modelos son más altos
    const lowW = SC([area('SO', rect(40, 0, 56, 44), [feat('SW', 'dense', rect(47, 0, 48, 44), 1.0)])]);
    const A2 = mk(VEH, 0, 43, yy, { h: 1.7 }), B2 = mk(VEH, 1, 52, yy, { h: 1.7 }); A2.flags.rangedAttackedTurn = TURN; B2.flags.rangedAttackedTurn = TURN;
    eq('D-SOLID-OVER', vis(A2, B2, lowW), true, 'muro dense de 1" más bajo que los modelos: se ve por encima'); }
  // ---------- 13.08 Benefit of cover
  { const ar = area('C', rect(40, 0, 56, 44), [feat('C1', rnd() < 0.5 ? 'light' : 'exposed', rect(54, 42, 55, 43), 1)]), sc = SC([ar]);
    const A = mk(VEH, 0, ur(5, 30), ya); A.flags.rangedAttackedTurn = TURN;
    const Bi = mk(INF, 1, 48, y, { count: 1 }), Bo = mk(INF, 1, 36, y), Bv = mk(VEH, 1, 48, y);
    eq('D-COVER-INF', cov(A, Bi, sc), true, 'INFANTRY dentro de un área: cobertura (13.08)');
    eq('D-COVER-OUT', cov(A, Bo, SC([])), false, 'INFANTRY fuera de áreas y totalmente visible: sin cobertura');
    eq('D-COVER-VEH', cov(A, Bv, SC([area('C', rect(40, 0, 56, 44), [feat('C1', 'exposed', rect(54, 42, 55, 43), 1)])])), false, 'VEHICLE dentro de un área pero totalmente visible: sin cobertura');
    const Bm = mk(INF, 1, 48, y, { count: 2 }); U.alive(Bm)[1].x = 36; eq('D-COVER-MIX', cov(A, Bm, sc), false, 'si UN modelo no cumple, la unidad no tiene cobertura (13.08: «every model»)');
    eq('D-COVER-IGN', cov(A, Bi, sc, { ignoresCover: true }), false, '[IGNORES COVER] anula la cobertura (24.18)');
    eq('D-COVER-STEALTH-IGN', cov(A, Bi, sc, { ignoresCover: true, }) , false, 'sin Stealth, Ignores Cover anula');
    const slab = SC([area('S', rect(20, 0, 30, 44), [feat('S1', 'light', rect(21, 42, 22, 43), 4)])]); const A2 = mk(VEH, 0, 12, ya), B2 = mk(VEH, 1, 36, y); A2.flags.rangedAttackedTurn = TURN;
    eq('D-COVER-OBSC', cov(A2, B2, slab), true, 'no totalmente visible por un área obscuring: cobertura (13.08)');
    // within por peana: INFANTRY cuya peana toca el área tiene cobertura
    const Be = mk(INF, 1, 39.7, y); eq('D-COVER-WITHIN', cov(A, Be, sc), true, 'INFANTRY con la peana tocando el área está within → cobertura'); }
  // ---------- Simetría y consistencia (06.01): sin hidden ni Lone Operative la visibilidad es simétrica; fully ⇒ visible
  { const sl = rnd() < 0.5 ? SC([area('S', rect(20, 0, 30, 44), [feat('S1', 'light', rect(21, 42, 22, 43), 4)])]) : SC([area('S', rect(ur(10, 25), ur(5, 20), ur(30, 45), ur(25, 40)), [feat('S1', 'dense', rect(24, 18, 26, 22), 6)])]);
    const A = mk(VEH, 0, ur(2, 58), ur(2, 42)), B = mk(VEH, 1, ur(2, 58), ur(2, 42)); A.flags.rangedAttackedTurn = TURN; B.flags.rangedAttackedTurn = TURN;
    const ok = Math.hypot(A.models[0].x - B.models[0].x, A.models[0].y - B.models[0].y) > 3.2;
    if (ok) { eq('D-SYM', vis(A, B, sl), vis(B, A, sl), 'la visibilidad modelo↔modelo es simétrica'); const fv = T.modelFullyVisible(A.models[0], B.models[0], env(sl, [A.models[0], B.models[0]])); if (fv) eq('D-FULL-IMPLIES-VIS', vis(A, B, sl), true, 'totalmente visible implica visible'); } }
}
const ids = Object.keys(viol);
console.log(`Oráculo D: ${checks} comprobaciones (semilla ${seed}, ${N} ensayos)`);
if (!ids.length) { console.log('  OK (terreno / visibilidad / cobertura)'); process.exit(0); }
for (const id of ids) console.log(`  ${id}: ${viol[id].length} violaciones, p. ej.: ${viol[id][0]}`);
process.exit(1);
