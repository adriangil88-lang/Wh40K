'use strict';
// Oráculo E — control de objetivos (reglas 14.01, 14.01.01, 14.02, 14.02.01, 14.03 y FAQ).
// Calcula el nivel de control con geometría propia (distancia punto–rectángulo, marcador de 40 mm, 5" verticales) y compara con terrain.updateControl.
// Uso: node audit/oracle_e.js <semilla> <ensayos>
const path = require('path'), E = path.join(__dirname, '..');
const T = require(path.join(E, 'terrain')), R = require(path.join(E, 'roster')), U = require(path.join(E, 'unit'));
const seed = +(process.argv[2] || 1), N = +(process.argv[3] || 300);
let s = seed >>> 0; const rnd = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const ur = (a, b) => a + (b - a) * rnd(), pick = a => a[Math.floor(rnd() * a.length)];
const db = R.loadDB(); const viol = {}; let checks = 0;
const eq = (id, got, want, msg) => { checks++; if (JSON.stringify(got) !== JSON.stringify(want)) (viol[id] ||= []).push(`${msg} → motor=${JSON.stringify(got)}, regla=${JSON.stringify(want)}`); };
const MARK_R = 20 * 0.0393701;   // marcador de objetivo: 40 mm de diámetro (14.01.01)
const NAMES = ['INTERCESSOR SQUAD', 'TERMINATOR SQUAD', 'RHINO', 'FENRISIAN WOLVES'];   // el último tiene OC 0: está en rango pero no controla (14.02)
const mk = (name, owner, count) => { const u = R.makeUnit(db, name, { owner, count }); u.location = 'battlefield'; u.flags = u.flags || {}; U.alive(u).forEach(m => { m.onBattlefield = true; m.len = 0; m.rot = 0; m.h = 1.5; m.z = 0; m.mods = m.mods || {}; }); return u; };
const OC = m => { const v = m.prof && m.prof.OC; return typeof v === 'number' ? v : 0; };   // característica OC de la hoja de datos
// distancia de un punto a un rectángulo [x0,x1]x[y0,y1] (0 si dentro)
const dRect = (x, y, r) => Math.hypot(Math.max(r[0] - x, 0, x - r[2]), Math.max(r[1] - y, 0, y - r[3]));
const edgeOK = (v, lo) => Math.abs(v - lo) > 0.12;   // evita casos en el borde exacto

function evaluate(o, units, sc, geomIn) {
  const lv = [0, 0], ctl = [new Set(), new Set()];
  for (const u of units) for (const m of U.alive(u)) { if (!geomIn(m)) continue; const oc = u.battleShocked ? 0 : OC(m); lv[u.owner] += oc; if (oc >= 1) ctl[u.owner].add(u); }
  return { lv, ctl };
}
for (let i = 0; i < N; i++) {
  const rect = [20, 15, 30, 25], poly = [[rect[0], rect[1]], [rect[2], rect[1]], [rect[2], rect[3]], [rect[0], rect[3]]];
  const terrainObj = rnd() < 0.5; const o = terrainObj ? { id: 'O1', areaId: 'A1', controller: null } : { id: 'O1', x: 25, y: 20, controller: null };
  const sc = { areas: [{ id: 'A1', poly, polys: [poly], features: [] }], objectives: [o], board: { w: 60, h: 44 } };
  const units = []; const geom = terrainObj ? (m => dRect(m.x, m.y, rect) <= (m.r || 0)) : (m => Math.hypot(m.x - 25, m.y - 20) <= 3 + (m.r || 0) + MARK_R && Math.max(0, m.z) <= 5);
  for (let k = 0; k < 1 + Math.floor(rnd() * 4); k++) {
    const u = mk(pick(NAMES), k % 2, 1 + Math.floor(rnd() * 4)); if (rnd() < 0.2) u.battleShocked = true; units.push(u);
    U.alive(u).forEach(m => { let ok = false; for (let t = 0; t < 40 && !ok; t++) { m.x = ur(14, 36); m.y = ur(10, 30); m.z = rnd() < 0.2 ? ur(0, 8) : 0;
      if (rnd() < 0.5) { if (terrainObj) { const side = pick([0, 1, 2, 3]), d = ur(0.05, 1.4); if (side < 2) { m.x = side ? rect[2] + d : rect[0] - d; m.y = ur(rect[1], rect[3]); } else { m.y = side === 3 ? rect[3] + d : rect[1] - d; m.x = ur(rect[0], rect[2]); } } else { const a = ur(0, 6.28), d = 3 + m.r + MARK_R + ur(-0.6, 0.6); m.x = 25 + d * Math.cos(a); m.y = 20 + d * Math.sin(a); if (rnd() < 0.5) m.z = ur(3.5, 6.5); } }
      ok = terrainObj ? edgeOK(dRect(m.x, m.y, rect), m.r) : (edgeOK(Math.hypot(m.x - 25, m.y - 20), 3 + m.r + MARK_R) && edgeOK(m.z, 5)); if (terrainObj) m.z = 0; } });
  }
  const ex = evaluate(o, units, sc, geom); const want = ex.lv[0] > ex.lv[1] ? 0 : ex.lv[1] > ex.lv[0] ? 1 : null;
  const got = T.controlLevels(o, units, sc); eq('E-LEVEL', got.lv, ex.lv, `${terrainObj ? 'objetivo de terreno' : 'marcador'}: nivel de control = suma de OC de modelos en rango (14.02); battle-shocked cuenta 0`);
  T.updateControl(o, units, sc); eq('E-CTRL', o.controller, want, 'controla quien tiene el nivel más alto; empate sin asegurar → nadie (14.02)');
  eq('E-CONTROLLING', (o.controlling || []).map(u => u.id).sort(), want == null ? [] : [...ex.ctl[want]].map(u => u.id).sort(), 'unidades «controlling»: dentro de rango, con algún modelo OC≥1 (14.02)');
  // 14.03 asegurado: se mantiene sin unidades y en empate; se pierde solo si el rival tiene nivel mayor al final de una fase
  { const o2 = { id: 'O2', areaId: 'A1', controller: 0, secured: 0 }; const sc2 = { areas: sc.areas, objectives: [o2] };
    T.updateControl(o2, [], sc2); eq('E-SEC-EMPTY', o2.controller, 0, 'asegurado: sigue bajo control sin unidades en rango (14.03)');
    const a = mk('INTERCESSOR SQUAD', 0, 2), b = mk('INTERCESSOR SQUAD', 1, 2); [a, b].forEach(u => U.alive(u).forEach((m, j) => { m.x = 22 + j; m.y = 20; }));
    T.updateControl(o2, [a, b], sc2); eq('E-SEC-TIE', o2.controller, 0, 'asegurado: empate de niveles no lo pierde');
    const c = mk('INTERCESSOR SQUAD', 1, 3); U.alive(c).forEach((m, j) => { m.x = 25 + j; m.y = 22; }); T.updateControl(o2, [a, b, c], sc2); eq('E-SEC-LOST', o2.controller, 1, 'asegurado: el rival con nivel mayor lo conquista (14.03)');
    eq('E-SEC-CLEAR', o2.secured == null, true, 'asegurado: la marca desaparece al perderlo'); }
  // FAQ: el mismo modelo cuenta para todos los objetivos a su alcance
  { const o3 = { id: 'O3', x: 25, y: 20 }, o4 = { id: 'O4', x: 25, y: 22 }; const a = mk('INTERCESSOR SQUAD', 0, 1); const m = U.alive(a)[0]; m.x = 25; m.y = 21; m.z = 0;
    const sc3 = { areas: [], objectives: [o3, o4] }; eq('E-FAQ-MULTI', [T.controlLevels(o3, [a], sc3).lv[0], T.controlLevels(o4, [a], sc3).lv[0]], [OC(m), OC(m)], 'FAQ 14.02: el OC de un modelo cuenta para cada objetivo a su alcance'); }
}

// ======================= Parte 2: secundarias vigentes (evalSec) con partida real y casos construidos =======================
async function part2() {
  const W = require(path.join(E, 'index')), NET = require(path.join(E, 'net')), D = require(path.join(E, '..', 'app', 'www', 'data', 'board_layouts.json'));
  const layouts = Object.keys(D), CX = 30, CY = 22; let uid = 0;
  const lst = ['INTERCESSOR SQUAD', 'TERMINATOR SQUAD', 'RHINO'].map(n => ({ name: n, count: R.sizeRange(db.find(u => u.name === n)).min }));
  const ring = m => { const pts = [[m.x, m.y]]; for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8; pts.push([m.x + Math.cos(a) * m.r, m.y + Math.sin(a) * m.r]); } return pts; };
  const chars = db.filter(u => (u.keywords || []).includes('CHARACTER') && u.points && !u.legends);
  const byName = n => R.makeUnit(db, n, { owner: 1, count: 1 });
  const mkChar = (owner, lo) => { for (let t = 0; t < 300; t++) { const d = pick(chars); try { const x = R.makeUnit(db, d.name, { owner, count: 1 }); const w = x.models[0].prof.W; if (lo(w)) return x; } catch (e) { } } return null; };
  const rounds = Math.max(8, Math.floor(N / 15));
  for (let i = 0; i < rounds; i++) {
    const init = NET.makeInit({ lists: [lst, lst], layout: layouts[i % layouts.length], seed: i + seed, first: 0, maxRounds: 1, dets: [[], []], edition: '11e' });
    const g = NET.createGame(init, { W, db, D, ask: null, notify: async () => {} }); const S = g.secondaries, st = S.st[0], sc = g.scenario;
    const zone = p => g.areaPred('zone', p);
    const place = (u, x, y) => { u.location = 'battlefield'; U.alive(u).forEach((m, j) => { m.onBattlefield = true; m.x = x + j * 1.6; m.y = y; m.z = 0; m.len = 0; m.rot = 0; m.h = 1.5; }); };
    g.units.forEach(u => { u.location = 'reserves'; U.alive(u).forEach(m => { m.onBattlefield = false; }); });
    const mine = [], theirs = [];
    for (const [arr, owner] of [[mine, 0], [theirs, 1]]) for (let k = 0; k < 1 + Math.floor(rnd() * 3); k++) { const u = R.makeUnit(db, pick(['INTERCESSOR SQUAD', 'TERMINATOR SQUAD']), { owner, count: 1 + Math.floor(rnd() * 3) }); u.id = 'q' + (uid++); u.flags = u.flags || {}; g.units.push(u); arr.push(u); if (rnd() < 0.15) u.battleShocked = true; }
    [...mine, ...theirs].forEach(u => { const a = rnd() < 0.2 ? (() => { const ang = ur(0.4, 1.17), d = 0.8 + ur(5, 7); return [CX + d * Math.cos(ang) * pick([-1, 1]), CY + d * Math.sin(ang) * pick([-1, 1])]; })() : rnd() < 0.4 ? [CX + ur(-9, 9), CY + ur(-9, 9)] : [ur(3, 50), ur(3, 41)]; place(u, a[0], a[1]); });
    const ev = text => S.evalSec(0, text, 'x', st);
    // --- CENTRE GROUND (3" / 6")
    { const dC = u => Math.min(...U.alive(u).map(m => Math.hypot(m.x - CX, m.y - CY) - m.r)), base = mine.filter(u => !u.battleShocked).some(u => dC(u) <= 3);
      const tx = d => `One or more friendly units (excluding AIRCRAFT and battle-shocked units) are within 3" of the centre of the battlefield, and no enemy units are within ${d}" of the centre of the battlefield.`;
      for (const d of [3, 6]) if (![...mine, ...theirs].some(u => [3, 6].some(t => Math.abs(dC(u) - t) < 0.05))) eq('E-CENTRE', ev(tx(d)), base && !theirs.some(u => dC(u) <= d) ? 1 : 0, `Centre Ground ${d}": amigas ≤3" del centro y enemigas fuera de ${d}"`); }
    // --- ENGAGE ON ALL FRONTS: presencia en cuadrantes (special_rule de la carta)
    { const qOf = (x, y) => (x < CX ? 0 : 1) + (y < CY ? 0 : 2), qs = new Set(); let amb = false;
      for (const u of mine.filter(u => !u.battleShocked)) { if (U.alive(u).some(m => Math.abs(Math.hypot(m.x - CX, m.y - CY) - m.r - 6) < 0.06 || Math.abs(m.x - CX) < m.r + 0.06 || Math.abs(m.y - CY) < m.r + 0.06)) amb = true;
        if (U.alive(u).some(m => Math.hypot(m.x - CX, m.y - CY) - m.r <= 6)) continue; const q = new Set(U.alive(u).flatMap(ring).map(([x, y]) => qOf(x, y))); if (q.size === 1) qs.add([...q][0]); }
      if (!amb) for (const [w, n] of [['two', 2], ['three', 3], ['four', 4]]) eq('E-ENGAGE', ev(`You have a presence in ${w} table quarters.`), qs.size >= n ? 1 : 0, `Engage on All Fronts: ${n} cuadrantes`); }
    // --- DISPLAY OF MIGHT: wholly within No Man's Land
    { const inNML = u => U.alive(u).every(m => ring(m).every(([x, y]) => !(zone(0)(y, x) || zone(1)(y, x)))   /* los predicados de zona usan coordenadas de página (44x60): se transpone */), cnt = us => us.filter(u => !u.battleShocked).filter(inNML).length;
      if (process.env.DBG) { const f = us => us.map(u => [u.name, u.battleShocked, inNML(u), U.alive(u).map(m => [m.x.toFixed(1), m.y.toFixed(1), m.r.toFixed(2)].join(',')).join(' ')]); console.log('DBG', init.layout, JSON.stringify(f(mine)), JSON.stringify(f(theirs))); }
      eq('E-DISPLAY', ev("There are more friendly units than enemy units (excluding AIRCRAFT and battle-shocked units) wholly within No Man's Land."), cnt(mine) > cnt(theirs) ? 1 : 0, "Display of Might: más unidades amigas que enemigas wholly within No Man's Land"); }
    // --- Objetivos: Defend Stronghold / Secure No Man's Land
    { const objs = sc.objectives || []; objs.forEach(o => { o.controller = rnd() < 0.4 ? 0 : rnd() < 0.5 ? 1 : null; });
      const nml = objs.filter(o => !(zone(0)(o.y, o.x) || zone(1)(o.y, o.x)));
      eq('E-DEFEND', ev('You control your home objective.'), objs.some(o => o.role === 'home0' && o.controller === 0) ? 1 : 0, 'Defend Stronghold: controlas tu objetivo de casa');
      eq('E-NML-OBJ', ev("You control two or more objectives within No Man's Land (excluding your home objective)."), nml.filter(o => o.controller === 0 && o.role !== 'home0').length >= 2 ? 1 : 0, "Secure No Man's Land: ≥2 objetivos en No Man's Land bajo tu control"); }
    // --- Bajas (eventos reales modelDestroyed): Assassination / Bring It Down
    { S.modelsDestroyed.length = 0; g.turn = 2; const mine0 = R.makeUnit(db, 'TRAJANN VALORIS', { owner: 0, count: 1 });
      const kill = async x => { x.id = 'q' + (uid++); x.flags = x.flags || {}; g.units.push(x); x.location = 'battlefield'; await g.trigger('modelDestroyed', x.models[0]); };
      const A1 = 'For each enemy CHARACTER model destroyed this turn.', A2 = 'For each of those models with a W of 4 or more.', A3 = 'One or more enemy CHARACTER models were destroyed this turn.';
      const B1 = 'For each enemy model with a Wounds characteristic of 10 or more that is destroyed this turn.', B2 = 'One or more enemy models with a Wounds characteristic of 10 or more were destroyed this turn.';
      eq('E-ASSA-0', [ev(A1), ev(A2), ev(A3)], [0, 0, 0], 'Assassination: sin bajas de CHARACTER enemigos no puntúa');
      await kill(mine0); eq('E-ASSA-OWN', [ev(A1), ev(A3), ev(B1)], [0, 0, 0], 'Assassination/Bring It Down: una baja propia no puntúa');
      await kill(byName('TRAITOR ENFORCER'));          // CHARACTER con W=3: cuenta 1 pero no el bonus de W≥4
      eq('E-ASSA-W3', [ev(A1), ev(A2), ev(A3)], [1, 0, 1], 'Assassination: CHARACTER con W=3 puntúa pero sin bonus (W≥4)');
      await kill(byName('ASMODAI'));                   // W=4: sí cuenta para el bonus
      eq('E-ASSA-W4', [ev(A1), ev(A2), ev(A3), ev(B1)], [2, 1, 1, 0], 'Assassination: W=4 cuenta para «W de 4 o más»; no es W≥10');
      await kill(byName('SHIELD-CAPTAIN IN ALLARUS TERMINATOR ARMOUR')); await kill(byName('LAND SPEEDER'));   // W=9: no cuenta para Bring It Down
      eq('E-BRING-W9', [ev(B1), ev(B2)], [0, 0], 'Bring It Down: W=9 no llega a 10');
      await kill(byName('TRAJANN VALORIS'));           // W=10 CHARACTER: cuenta en ambas
      eq('E-BRING-W10', [ev(B1), ev(B2), ev(A1), ev(A2)], [1, 1, 4, 3], 'Bring It Down: W=10 cuenta; Assassination: 4 CHARACTER, 3 con W≥4');
      await kill(byName('RHINO')); eq('E-BRING-NONCHAR', [ev(B1), ev(A1)], [2, 4], 'Bring It Down cuenta cualquier modelo con W≥10 (no solo CHARACTER)');
      g.turn = 3; eq('E-ASSA-TURN', [ev(A1), ev(A3)], [0, 0], 'Assassination: solo cuentan las bajas de este turno'); }
  }
}
(async () => { await part2();
const ids = Object.keys(viol);
console.log(`Oráculo E: ${checks} comprobaciones (semilla ${seed}, ${N} ensayos)`);
if (!ids.length) { console.log('  OK (control de objetivos)'); process.exit(0); }
for (const id of ids) console.log(`  ${id}: ${viol[id].length} violaciones, p. ej.: ${viol[id][0]}`);
process.exit(1);
})().catch(e => { console.error('ORACLE-ERR', e); process.exit(2); });
