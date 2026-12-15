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
// ======================= Parte 3: puntuación de extremo a extremo por carta (missionEndOfTurn) =======================
async function part3() {
  const W = require(path.join(E, 'index')), NET = require(path.join(E, 'net')), D = require(path.join(E, '..', 'app', 'www', 'data', 'board_layouts.json'));
  const CARDS = W.M.CARDS, KEYS = require(path.join(E, 'secondaries')).KEYS, layouts = Object.keys(D), CX = 30, CY = 22; let uid = 0;
  const lst = ['INTERCESSOR SQUAD', 'TERMINATOR SQUAD', 'RHINO'].map(n => ({ name: n, count: R.sizeRange(db.find(u => u.name === n)).min }));
  const vpOf = (name, idx, sec = 0) => CARDS[KEYS[name]].scoring[sec].items[idx].vp;
  const ring = m => { const pts = [[m.x, m.y]]; for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8; pts.push([m.x + Math.cos(a) * m.r, m.y + Math.sin(a) * m.r]); } return pts; };
  const rounds = Math.max(10, Math.floor(N / 10));
  for (let i = 0; i < rounds; i++) {
    const init = NET.makeInit({ lists: [lst, lst], layout: layouts[(i * 7) % layouts.length], seed: i + seed + 500, first: 0, maxRounds: 5, dets: [[], []], edition: '11e' });
    const g = NET.createGame(init, { W, db, D, ask: null, notify: async () => {} }); const S = g.secondaries, sc = g.scenario, MS = g.mission;
    const zone = p => (x, y) => g.areaPred('zone', p)(y, x), terr = p => (x, y) => g.areaPred('terr', p)(y, x);   // coordenadas de motor
    const anyIn = (u, pr) => U.alive(u).some(m => ring(m).some(([x, y]) => pr(x, y))), allIn = (u, pr) => U.alive(u).every(m => ring(m).every(([x, y]) => pr(x, y)));
    const edgeD = (u, e) => Math.min(...U.alive(u).map(m => e === 'l' ? m.x - m.r : e === 'r' ? 60 - m.x - m.r : e === 't' ? m.y - m.r : 44 - m.y - m.r));
    g.units.forEach(u => { u.location = 'reserves'; U.alive(u).forEach(m => { m.onBattlefield = false; }); });
    const mk = (owner, n) => { const u = R.makeUnit(db, pick(['INTERCESSOR SQUAD', 'TERMINATOR SQUAD']), { owner, count: 1 + Math.floor(rnd() * 3) }); u.id = 'z' + (uid++); u.flags = u.flags || {}; u.startingStrength = U.alive(u).length; g.units.push(u); u.location = 'battlefield';
      const x = rnd() < 0.5 ? ur(2, 58) : (rnd() < 0.5 ? ur(0.5, 7) : ur(53, 59.5)), y = ur(1, 43); U.alive(u).forEach((m, j) => { m.onBattlefield = true; m.x = Math.min(59, x + j * 1.6); m.y = y; m.z = 0; m.len = 0; m.rot = 0; m.h = 1.5; }); if (rnd() < 0.15) u.battleShocked = true; return u; };
    const mine = [mk(0), mk(0), mk(0)], theirs = [mk(1), mk(1), mk(1)];
    const setCard = (owner, name) => { const st = S.st[owner]; S.setup = true; st.mode = 'tactical'; st.active = [name]; st.achieved = []; st.vpRound = {}; st.vpTotal = 0; st.vpCard = {}; MS.secVP = [0, 0]; return st; };
    const end = async (activeP, round = 2) => { g.round = round; g.turn = (round - 1) * 2 + 1 + activeP; await g.trigger('missionEndOfTurn', activeP); };
    const got = () => MS.secVP[0];
    // ---- BEHIND ENEMY LINES (3 PV por unidad wholly en la zona rival, máx. 5; se descarta al lograrse)
    { const st = setCard(0, 'BEHIND ENEMY LINES'); mine.forEach(u => { if (rnd() < 0.7) { const z = []; for (let t = 0; t < 80 && !z.length; t++) { const x = ur(1, 59), y = ur(1, 43); if (zone(1)(x, y)) z.push([x, y]); } if (z.length) U.alive(u).forEach((m, j) => { m.x = z[0][0] + j * 1.6; m.y = z[0][1]; }); } });
      const n = mine.filter(u => !u.battleShocked && allIn(u, zone(1))).length, want = Math.min(5, n * vpOf('BEHIND ENEMY LINES', 0)); await end(0);
      eq('E-BEL', got(), want, `Behind Enemy Lines: 3 PV por unidad wholly en la zona rival (máx. 5), n=${n}`); eq('E-BEL-DISC', st.active.length, n > 0 ? 0 : 1, 'carta táctica lograda se descarta'); }
    // ---- OUTFLANK (3 / 5): fin de TU turno
    { const st = setCard(0, 'OUTFLANK'); mine.forEach(u => { if (rnd() < 0.8) { const e = pick(['l', 'r', 't', 'b']), d = ur(4.6, 7.4), o2 = ur(4, 40); U.alive(u).forEach((m, j) => { if (e === 'l') { m.x = d + m.r; m.y = o2 + j * 1.6; } else if (e === 'r') { m.x = 60 - d - m.r; m.y = o2 + j * 1.6; } else if (e === 't') { m.y = d + m.r; m.x = o2 + j * 1.6; } else { m.y = 44 - d - m.r; m.x = o2 + j * 1.6; } }); } });
      const near = (u, e) => edgeD(u, e) <= 6, ok = u => !u.battleShocked, outT = u => !anyIn(u, terr(0));
      const a3 = mine.filter(ok).some(u => ['l', 'r', 't', 'b'].some(e => near(u, e)) && outT(u));
      let a5 = false; for (const [e1, e2] of [['l', 'r'], ['t', 'b']]) for (const u1 of mine.filter(ok)) for (const u2 of mine.filter(ok)) if (u1 !== u2 && near(u1, e1) && near(u2, e2) && (outT(u1) || outT(u2))) a5 = true;
      const bd = mine.some(u => ['l', 'r', 't', 'b'].some(e => Math.abs(edgeD(u, e) - 6) < 0.05)); await end(0); if (!bd) eq('E-OUTFLANK', got(), a5 ? vpOf('OUTFLANK', 1) : a3 ? vpOf('OUTFLANK', 0) : 0, `Outflank: 3 PV (un borde) / 5 PV (bordes opuestos) — a3=${a3} a5=${a5}`); }
    // ---- FORWARD POSITION: 5 PV, hogar rival y/o todos los de expansión
    { setCard(0, 'FORWARD POSITION'); const objs = sc.objectives || []; objs.forEach(o => { o.controller = rnd() < 0.5 ? 0 : rnd() < 0.5 ? 1 : null; });
      const ex = objs.filter(o => o.role === 'expansion'), w = objs.some(o => o.role === 'home1' && o.controller === 0) || (ex.length > 0 && ex.every(o => o.controller === 0)); await end(0);
      eq('E-FORWARD', got(), w ? 5 : 0, 'Forward Position: controlas el hogar rival y/o cada objetivo de expansión'); }
    // ---- A TEMPTING TARGET
    { const st = setCard(0, 'A TEMPTING TARGET'); const objs = sc.objectives || []; st.target = objs.find(o => !['home0', 'home1'].includes(o.role)) || null; objs.forEach(o => { o.controller = rnd() < 0.5 ? 0 : 1; });
      if (st.target) { const w = st.target.controller === 0 ? 5 : 0; await end(0); eq('E-TEMPT', got(), w, 'A Tempting Target: controlas tu objetivo tentador'); } }
    // ---- BEACON: fin del turno del RIVAL
    { const st = setCard(0, 'BEACON'); st.beacon = mine[0]; const b = mine[0]; const notZone = !anyIn(b, zone(0)), notTerr = !anyIn(b, terr(0));
      await end(1); eq('E-BEACON', got(), notTerr ? 5 : notZone ? 3 : 0, `Beacon: 5 PV fuera del territorio, 3 PV fuera de tu zona de despliegue`); const st2 = setCard(0, 'BEACON'); st2.beacon = mine[0]; await end(0); eq('E-BEACON-SLOT', got(), 0, 'Beacon solo puntúa al final del turno del rival'); }
    // ---- NO PRISONERS (2 PV por baja enemiga este turno, máx. 5; cualquier turno)
    { setCard(0, 'NO PRISONERS'); const k = Math.floor(rnd() * 4); MS.destroyedThisTurn = theirs.slice(0, Math.min(k, 3)).map(u => ({ owner: 1, unit: u })).concat([{ owner: 0, unit: mine[0] }]); await end(rnd() < 0.5 ? 0 : 1);
      eq('E-NOPRIS', got(), Math.min(5, 2 * Math.min(k, 3)), 'No Prisoners: 2 PV por unidad enemiga destruida (máx. 5), las propias no cuentan'); MS.destroyedThisTurn = []; }
    // ---- A GRIEVOUS BLOW táctica: 5 PV si cae una unidad enemiga de fuerza inicial ≥13
    { setCard(0, 'A GRIEVOUS BLOW'); theirs[0].startingStrength = rnd() < 0.5 ? 13 : 12; MS.destroyedThisTurn = [{ owner: 1, unit: theirs[0] }]; await end(0); eq('E-GRIEVOUS', got(), theirs[0].startingStrength >= 13 ? 5 : 0, 'A Grievous Blow: unidad enemiga con fuerza inicial ≥13 destruida'); MS.destroyedThisTurn = []; }
    // ---- OVERWHELMING FORCE: 3 PV por unidad enemiga destruida que empezó el turno en rango de objetivo (máx. 5)
    { setCard(0, 'OVERWHELMING FORCE'); const n = Math.floor(rnd() * 4); MS.startInRange = new Set(theirs.slice(0, 2)); MS.destroyedThisTurn = theirs.slice(0, Math.min(n, 3)).map(u => ({ owner: 1, unit: u })); await end(0);
      const c = theirs.slice(0, Math.min(n, 3)).filter(u => theirs.slice(0, 2).includes(u)).length; eq('E-OVERWHELM', got(), Math.min(5, 3 * c), 'Overwhelming Force: 3 PV por unidad enemiga que empezó el turno en rango de objetivo (máx. 5)'); MS.destroyedThisTurn = []; MS.startInRange = new Set(); }
    // ---- DEFEND STRONGHOLD: fin del turno del rival, desde la 2.ª ronda: 3 PV hogar + 2 PV (acumulativo) sin enemigos en tu zona
    { setCard(0, 'DEFEND STRONGHOLD'); const objs = sc.objectives || []; const h = objs.find(o => o.role === 'home0'); if (h) { h.controller = rnd() < 0.6 ? 0 : 1; const enIn = theirs.some(u => anyIn(u, zone(0)));
      const w = h.controller === 0 ? 3 + (enIn ? 0 : 2) : 0; await end(1, 2); eq('E-DEFEND-E2E', got(), w, 'Defend Stronghold: 3 PV (hogar) +2 PV si ningún enemigo está en tu zona (solo si se cumple el primero)');
      setCard(0, 'DEFEND STRONGHOLD'); h.controller = 0; await end(1, 1); eq('E-DEFEND-R1', got(), 0, 'Defend Stronghold no puntúa en la 1.ª ronda'); } }
    // ---- DISPLAY OF MIGHT: 2 PV en tu turno / 5 PV en el del rival
    { const inN = u => allIn(u, (x, y) => !(zone(0)(x, y) || zone(1)(x, y))), cnt = us => us.filter(u => !u.battleShocked && inN(u)).length, more = cnt(mine) > cnt(theirs);
      setCard(0, 'DISPLAY OF MIGHT'); await end(0); eq('E-DISPLAY-MY', got(), more ? 2 : 0, 'Display of Might: 2 PV al final de tu turno'); setCard(0, 'DISPLAY OF MIGHT'); await end(1); eq('E-DISPLAY-OPP', got(), more ? 5 : 0, 'Display of Might: 5 PV al final del turno del rival'); }
    // ---- BURDEN OF TRUST: 2 PV por objetivo guardado (máx. 5), fin del turno del rival
    { const st = setCard(0, 'BURDEN OF TRUST'); const objs = sc.objectives || []; st.guards = []; let n = 0;
      objs.slice(0, 4).forEach((o, k) => { o.controller = k % 3 === 0 ? 1 : 0; const u = mine[k % mine.length]; const inR = k % 2 === 0; if (inR) { const pt = o.role ? o : o; U.alive(u).forEach((m, j) => { m.x = o.x + j * 0.2; m.y = o.y; }); } else U.alive(u).forEach((m, j) => { m.x = 1; m.y = 1; });
        st.guards.push({ objId: o.id, unit: u }); });
      const need = st.guards.filter(gd => { const o = objs.find(x => x.id === gd.objId); return o.controller === 0 && U.alive(gd.unit).some(m => T.inRange(m, o, sc)); }).length; await end(1);
      eq('E-BURDEN', got(), Math.min(5, 2 * need), 'Burden of Trust: 2 PV por objetivo guardado (unidad en rango y objetivo bajo tu control), máx. 5'); }
    // ---- límites: 15 PV por ronda y 45 en total; 20 PV por carta Fixed
    { const st = setCard(0, 'NO PRISONERS'); st.vpRound[2] = 14; MS.secVP[0] = 14; MS.destroyedThisTurn = theirs.map(u => ({ owner: 1, unit: u })); await end(0); eq('E-CAP-ROUND', got(), 15, 'máximo 15 PV de secundarias por ronda'); MS.destroyedThisTurn = [];
      const st2 = setCard(0, 'NO PRISONERS'); st2.vpTotal = 44; st2.vpRound = {}; MS.secVP[0] = 44; MS.destroyedThisTurn = theirs.map(u => ({ owner: 1, unit: u })); await end(0); eq('E-CAP-TOTAL', got(), 45, 'máximo 45 PV de secundarias en total'); MS.destroyedThisTurn = []; }
  }
}
// ======================= Parte 4: primarias carta a carta (todas las condiciones reimplementadas aparte) =======================
async function part4() {
  const W = require(path.join(E, 'index')), NET = require(path.join(E, 'net')), D = require(path.join(E, '..', 'app', 'www', 'data', 'board_layouts.json'));
  const CARDS = W.M.CARDS, prims = Object.keys(CARDS).filter(k => CARDS[k].type === 'primary'), layouts = Object.keys(D); let uid = 0;
  const lst = ['INTERCESSOR SQUAD', 'TERMINATOR SQUAD'].map(n => ({ name: n, count: R.sizeRange(db.find(u => u.name === n)).min }));
  const roundOk = sec => { const t = String(sec).toUpperCase(); return r => /FIRST & SECOND/.test(t) ? r <= 2 : /SECOND & THIRD/.test(t) ? (r === 2 || r === 3) : /SECOND TO FOURTH/.test(t) ? (r >= 2 && r <= 4) : /FOURTH BATTLE ROUND ONWARDS/.test(t) ? r >= 4 : /SECOND BATTLE ROUND ONWARDS/.test(t) ? r >= 2 : /FIFTH BATTLE ROUND/.test(t) ? r === 5 : /FIRST BATTLE ROUND/.test(t) ? r === 1 : true; };
  const seen = new Set(); const unsup = new Set();
  const trials = Math.max(2, Math.floor(N / 30));
  for (const name of prims) for (let tr = 0; tr < trials; tr++) {
    const init = NET.makeInit({ lists: [lst, lst], layout: layouts[(tr * 5 + prims.indexOf(name)) % layouts.length], seed: tr + seed + 900 + prims.indexOf(name), first: 0, maxRounds: 5, dets: [[], []], edition: '11e', primary: name });
    const g = NET.createGame(init, { W, db, D, ask: null, notify: async () => {} }); const M = g.mission, sc = g.scenario, objs = sc.objectives || [], opp = 1;
    const terrP = who => (x, y) => g.areaPred('terr', who)(y, x), zoneP = who => (x, y) => g.areaPred('zone', who)(y, x);
    g.units.forEach(u => { u.location = 'reserves'; U.alive(u).forEach(m => { m.onBattlefield = false; }); });
    const mkU = owner => { const u = R.makeUnit(db, pick(['INTERCESSOR SQUAD', 'TERMINATOR SQUAD']), { owner, count: 1 + Math.floor(rnd() * 2) }); u.id = 'y' + (uid++); u.flags = u.flags || {}; g.units.push(u); u.location = 'battlefield'; const x = ur(2, 58), y = ur(2, 42); U.alive(u).forEach((m, j) => { m.onBattlefield = true; m.x = x + j * 1.6; m.y = y; m.z = 0; m.len = 0; m.rot = 0; m.h = 1.5; }); return u; };
    const mine = [mkU(0), mkU(0), mkU(0), mkU(0)], theirs = [mkU(1), mkU(1), mkU(1)];
    // ---- estado aleatorio del mundo
    objs.forEach(o => { o.controller = rnd() < 0.45 ? 0 : rnd() < 0.5 ? 1 : null; o.states = {}; o.stateTurn = {}; if (rnd() < 0.4) o.states.decoyed = 0; if (rnd() < 0.4) o.states.triangulated = 0; if (rnd() < 0.4) o.states.consecrated = pick([0, 0, 1]); });
    const snap = new Set(objs.filter(() => rnd() < 0.5).map(o => o.id)); M.snapCtl = [snap, new Set()];
    const dest = [...theirs.filter(() => rnd() < 0.5).map(u => ({ owner: 1, unit: u, killer: mine[0], killerInRange: rnd() < 0.5 })), ...mine.filter(() => rnd() < 0.3).map(u => ({ owner: 0, unit: u }))]; M.destroyedThisTurn = dest;
    M.destroyedPrevTurn = mine.filter(() => rnd() < 0.5).map(u => ({ owner: 0, unit: u })); M.startInRange = new Set(theirs.filter(() => rnd() < 0.5)); M.startInRangeCentral = new Set(theirs.filter(() => rnd() < 0.4)); M.startAreas = new Map(theirs.map(u => [u, rnd() < 0.5 ? ['T01'] : []]));
    (sc.areas || []).forEach(a => { a.states = {}; a.stateTurn = {}; });
    const trapT = 3; const roundSel = pick([1, 2, 3, 4, 5]); g.round = roundSel;
    (sc.areas || []).forEach(a => { if (rnd() < 0.4) { a.states.trapped = 0; a.stateTurn.trapped = rnd() < 0.8 ? (roundSel - 1) * 2 + 1 : 99; } });
    M.markers = objs.filter(() => rnd() < 0.4).flatMap(o => [{ owner: 0, objId: o.id, areaId: null }]).concat(rnd() < 0.5 ? [{ owner: 1, objId: null, areaId: ((sc.areas || [])[0] || {}).id }] : []);
    const flagTurn = (roundSel - 1) * 2 + 1; M.turnFlags = []; for (const f of ['securedAsset', 'vanguardOp', 'sensorSweep', 'action:EXTRACT INTELLIGENCE']) if (rnd() < 0.4) M.turnFlags.push({ p: 0, turn: flagTurn, flag: f, unit: mine[0] }); for (let k = 0; k < Math.floor(rnd() * 3); k++) M.turnFlags.push({ p: 0, turn: flagTurn, flag: 'sabotage', unit: mine[k % 4] });
    M.surveilled = theirs.filter(() => rnd() < 0.5).map(u => ({ p: 0, turn: flagTurn, unit: u })); M.condemned = [[], theirs.slice(0, 2)]; M.condemned[0] = theirs.slice(0, 2); M.condSnap = new Set(theirs.slice(0, 2));
    if (rnd() < 0.6) { const cu = [...M.condSnap][0]; if (cu) { cu.location = 'reserves'; U.alive(cu).forEach(m => { m.onBattlefield = false; }); } }
    // posiciones: sesgadas para producir cuadrantes y zonas
    mine.forEach(u => { if (rnd() < 0.6) { const q = Math.floor(rnd() * 4), x = (q & 1 ? 30 : 0) + ur(8, 22), y = (q & 2 ? 22 : 0) + ur(7, 15); U.alive(u).forEach((m, j) => { m.x = x + j * 1.6; m.y = y; }); } });
    // ---- evaluador independiente (texto → valor); usa solo el estado definido arriba
    const home = who => objs.find(o => o.role === 'home' + who), ctrl = o => o.controller === 0, mineO = objs.filter(ctrl), theirO = objs.filter(o => o.controller === 1);
    const exH = mineO.filter(o => o.role !== 'home0'), exHH = mineO.filter(o => o.role !== 'home0' && o.role !== 'home1'), oppT = o => terrP(opp)(o.x, o.y);
    const ring = m => { const pts = [[m.x, m.y]]; for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8; pts.push([m.x + Math.cos(a) * m.r, m.y + Math.sin(a) * m.r]); } return pts; };
    const allIn = (u, pr) => u.location === 'battlefield' && U.alive(u).every(m => ring(m).every(([x, y]) => pr(x, y))), anyIn = (u, pr) => U.alive(u).some(m => ring(m).some(([x, y]) => pr(x, y)));
    const rng = (m, o) => Math.hypot(m.x - o.x, m.y - o.y) <= 3 + (m.r || 0) + MARK_R && Math.max(0, m.z) <= 5;
    const areaMk = mk => { if (mk.length !== 1 || mk[0].areaId == null) return 0; const ar = (sc.areas || []).find(a => a.id === mk[0].areaId); if (!ar) return 0; const inA = who => g.units.some(u => u.owner === who && u.location === 'battlefield' && U.alive(u).some(m => T.inArea(m, ar))); return inA(0) && !inA(1) ? 1 : 0; };
    const ok = u => !u.battleShocked, cx = 30, cy = 22;
    const quarters = () => { const qs = new Set(); for (const u of mine) { if (U.alive(u).some(m => Math.hypot(m.x - cx, m.y - cy) - m.r <= 6)) continue; const q = new Set(U.alive(u).flatMap(ring).map(([x, y]) => (x < cx ? 0 : 1) + (y < cy ? 0 : 2))); if (q.size === 1) qs.add([...q][0]); } return qs.size; };
    const markersMine = M.markers.filter(k => k.owner === 0), markersOpp = M.markers.filter(k => k.owner === 1), flags = f => M.turnFlags.filter(x => x.p === 0 && x.flag === f).length, st = (arr, k) => arr.filter(o => o.states && o.states[k] === 0);
    const trappedNow = (sc.areas || []).filter(a => a.states.trapped === 0 && a.stateTurn.trapped === (roundSel - 1) * 2 + 1);   // g.turn en mi turno
    const cond = text => {
      switch (text) {
        case 'You control one or more central objectives.': return mineO.some(o => o.role === 'central') ? 1 : 0;
        case 'You control one or more objectives (excluding your home objective).': return exH.length ? 1 : 0;
        case 'You control one or more objectives (excluding home objectives).': return exHH.length ? 1 : 0;
        case 'For each objective you control (excluding your home objective).': return exH.length;
        case 'For each objective you control.': return mineO.length;
        case 'You control more objectives than your opponent.': return mineO.length > theirO.length ? 1 : 0;
        case "You control your opponent's home objective.": return home(1) && home(1).controller === 0 ? 1 : 0;
        case 'You control three or more objectives.': return mineO.length >= 3 ? 1 : 0;
        case 'You control two or more objectives.': return mineO.length >= 2 ? 1 : 0;
        case 'You control four or more objectives.': return mineO.length >= 4 ? 1 : 0;
        case 'You control one or more objectives you did not control at the start of the turn (excluding your home objective).': return exH.some(o => !snap.has(o.id)) ? 1 : 0;
        case 'For each objective you control that you did not control at the start of the turn (excluding your home objective).': return exH.filter(o => !snap.has(o.id)).length;
        case 'You control one or more central objectives and one or more expansion objectives.': return mineO.some(o => o.role === 'central') && mineO.some(o => o.role === 'expansion') ? 1 : 0;
        case 'For each of those objectives (excluding your home objective) if you control your home objective.': return home(0) && home(0).controller === 0 ? exH.length : 0;
        case 'One or more of those objectives is a central objective.': return exH.some(o => o.role === 'central') ? 1 : 0;
        case 'One or more enemy units were destroyed this turn.': return dest.some(d => d.owner === 1) ? 1 : 0;
        case 'For each enemy unit destroyed this turn.': return dest.filter(d => d.owner === 1).length;
        case 'More enemy units were destroyed this turn than friendly units were destroyed in the previous turn.': return dest.filter(d => d.owner === 1).length > M.destroyedPrevTurn.filter(d => d.owner === 0).length ? 1 : 0;
        case 'One or more enemy units were destroyed this turn by a friendly unit that was within range of one or more objectives.': return dest.some(d => d.owner === 1 && d.killer && d.killer.owner === 0 && d.killerInRange) ? 1 : 0;
        case 'One or more enemy units that started the turn within range of one or more objectives were destroyed this turn.':
        case 'One or more enemy units that started the turn within range of one or more objectives are destroyed.': return dest.some(d => d.owner === 1 && M.startInRange.has(d.unit)) ? 1 : 0;
        case 'One or more enemy units that started the turn within range of one or more central objectives are destroyed.': return dest.some(d => d.owner === 1 && M.startInRangeCentral.has(d.unit)) ? 1 : 0;
        case 'One or more enemy units that started the turn within a terrain area are destroyed.': return dest.some(d => d.owner === 1 && (M.startAreas.get(d.unit) || []).length) ? 1 : 0;
        case 'One or more enemy units that started the turn within a terrain area were destroyed, if that terrain area is trapped.': return dest.some(d => d.owner === 1 && (M.startAreas.get(d.unit) || []).some(id => (sc.areas || []).some(a => a.id === id && a.states.trapped === 0))) ? 1 : 0;
        case 'One or more condemned enemy units left the battlefield this turn.': return M.condemned[0].some(u => M.condSnap.has(u) && !(u.location === 'battlefield' && U.alive(u).length)) ? 1 : 0;
        case "For each of those objectives that is within your opponent's territory.": return name === 'DETERMINED ACQUISITION' ? mineO.filter(oppT).length : objs.filter(o => o.states.decoyed === 0).filter(oppT).length;
        case 'For each objective that is decoyed (see reverse).': return st(objs, 'decoyed').length;
        case 'Four or more objectives are decoyed.': return st(objs, 'decoyed').length >= 4 ? 1 : 0;
        case 'One objective is triangulated (see reverse).': return st(objs, 'triangulated').length === 1 ? 1 : 0;
        case 'Two objectives are triangulated.': return st(objs, 'triangulated').length === 2 ? 1 : 0;
        case 'Three or more objectives are triangulated.': return st(objs, 'triangulated').length >= 3 ? 1 : 0;
        case 'One or two objectives are consecrated.': return [1, 2].includes(st(objs, 'consecrated').length) ? 1 : 0;
        case 'Three or more objectives are consecrated.': return st(objs, 'consecrated').length >= 3 ? 1 : 0;
        case "Your opponent's home objective is consecrated.": return home(1) && home(1).states.consecrated === 0 ? 1 : 0;
        case 'For each terrain area trapped this turn.': return trappedNow.length;
        case 'For each of those terrain areas that is an objective.': return trappedNow.filter(a => objs.some(o => o.areaId === a.id)).length;
        case 'A friendly unit secured the asset this turn (see reverse).': return flags('securedAsset') ? 1 : 0;
        case 'For each friendly unit that committed sabotage this turn (see reverse).': return flags('sabotage');
        case 'A friendly unit performed a vanguard operation this turn.': return flags('vanguardOp') ? 1 : 0;
        case 'A friendly unit performed a sensor sweep this turn.': return flags('sensorSweep') ? 1 : 0;
        case 'For each friendly unit that completed the Extract Intelligence action this turn.': return flags('action:EXTRACT INTELLIGENCE');
        case 'Three or more of your operation markers are on the battlefield.': return markersMine.length >= 3 ? 1 : 0;
        case "One of your operation markers is within range of your opponent's home objective.": return markersMine.some(k => home(1) && k.objId === home(1).id) ? 1 : 0;
        case "None of your opponent's operation markers are on the battlefield.": return markersOpp.length ? 0 : 1;
        case 'For each of your operation markers within range of one of those objectives (see reverse).': return markersMine.filter(k => mineO.some(o => o.role === 'central' && o.id === k.objId)).length;
        case 'No enemy units are wholly within your territory.': return theirs.some(u => u.location === 'battlefield' && allIn(u, terrP(0))) ? 0 : 1;
        case 'Three or more friendly units are wholly within three different table quarters and not within 6" of the centre of the battlefield.': return quarters() >= 3 ? 1 : 0;
        case 'Four or more friendly units are wholly within four different table quarters and not within 6" of the centre of the battlefield.': return quarters() >= 4 ? 1 : 0;
        case "For each of those units that is within range of one or more objectives in your opponent's territory.": return M.turnFlags.filter(x => x.p === 0 && x.turn === g.turn && x.flag === 'sabotage' && x.unit.location === 'battlefield' && objs.some(o => oppT(o) && U.alive(x.unit).some(m => rng(m, o)))).length;
        case "Only one of your opponent's operation markers is on the battlefield, if one or more of your units are within the same terrain area as that operation marker, and no enemy units are within that terrain area.": return areaMk(markersOpp);
        case 'Only one of your operation markers is on the battlefield, if one or more of your units are within the same terrain area as that marker, and no enemy units are within that terrain area.': return areaMk(markersMine);
        case 'One or more enemy units were surveilled this turn (see reverse), unless each of those units is within range of one or more objectives that have one or more operation markers within range of them.': { const S = M.surveilled.filter(x => x.p === 0 && x.turn === g.turn).map(x => x.unit); if (!S.length) return 0; return S.every(u => objs.some(o => M.markers.some(k => k.objId === o.id) && U.alive(u).some(m => rng(m, o)))) ? 0 : 1; }
        default: return undefined;
      }
    };
    const expectFor = (slot, activeP) => {   // slot: 'command' | 'turn' | 'end'
      let tot = 0; const c = CARDS[name], r = roundSel;
      for (const sec of c.scoring) {
        if (!roundOk(sec.section)(r)) continue;
        const w = (sec.when || '').toLowerCase(); let on = false;
        if (slot === 'end') on = !sec.when;
        else if (/command phase/.test(w)) on = (slot === 'command' && r < 5 && activeP === 0) || (slot === 'turn' && r === 5 && activeP === 0);
        else if (/end of a turn|either player/.test(w)) on = slot === 'turn';
        else if (/end of your turn/.test(w)) on = slot === 'turn' && activeP === 0;
        if (!on) continue;
        const groups = []; for (const it of sec.items) { if (it.combine === 'OR' && groups.length) groups[groups.length - 1].push(it); else groups.push([it]); }
        let prev = false;
        for (const grp of groups) { let best = 0; for (const it of grp) { const v = cond(it.text); if (v === undefined) { unsup.add(name + ' :: ' + it.text); continue; } if (it.cumulative && !prev) continue; best = Math.max(best, v * it.vp); } prev = best > 0; tot += best; }
      }
      return tot;
    };
    // ---- ejecutar en cada ranura
    const reset = () => { M.vp = [0, 0]; };
    g.turn = (roundSel - 1) * 2 + 1; mine.forEach(u => { u.location = 'battlefield'; });
    const unitsOff = () => { [...mine, ...theirs].forEach(u => { u.location = 'reserves'; U.alive(u).forEach(m => { m.onBattlefield = false; }); }); };
    { reset(); await g.trigger('missionEndOfCommand', 0); eq('E-PRIM-CMD', M.vp[0], roundSel < 5 ? expectFor('command', 0) : 0, `${name} r${roundSel}: fin de tu fase de mando`); }
    reset(); await g.trigger('missionEndOfTurn', 0); if (process.env.DBG && M.vp[0] !== expectFor('turn', 0)) console.log('DBGP', name, 'r' + roundSel, JSON.stringify(M.log.slice(-4)), 'exp', expectFor('turn', 0), 'flags', JSON.stringify(M.turnFlags.map(f => f.flag + '@' + f.turn)), 'g.turn', g.turn); eq('E-PRIM-TURN', M.vp[0], expectFor('turn', 0), `${name} r${roundSel}: fin de tu turno`);
    reset(); g.turn = (roundSel - 1) * 2 + 2; await g.trigger('missionEndOfTurn', 1); eq('E-PRIM-OPP', M.vp[0], expectFor('turn', 1), `${name} r${roundSel}: fin del turno del rival (solo «End of a turn»)`);
    // fin de batalla: objetivos asegurados para que el recálculo conserve los controladores; sin unidades en el campo para el resto
    unitsOff(); objs.forEach(o => { o.secured = o.controller === null ? null : o.controller; }); const ctlBefore = objs.map(o => o.controller);
    reset(); await g.trigger('endOfBattle'); if (objs.every((o, i) => o.controller === ctlBefore[i])) eq('E-PRIM-END', M.vp[0], expectFor('end', 0), `${name}: fin de la batalla`);
    // la misma carta no puede puntuar con una condición desconocida
  }
  eq('E-PRIM-COVER', [...unsup].sort(), [], 'todas las condiciones primarias tienen evaluador independiente');
}
(async () => { await part2(); await part3(); await part4();
const ids = Object.keys(viol);
console.log(`Oráculo E: ${checks} comprobaciones (semilla ${seed}, ${N} ensayos)`);
if (!ids.length) { console.log('  OK (control de objetivos)'); process.exit(0); }
for (const id of ids) console.log(`  ${id}: ${viol[id].length} violaciones, p. ej.: ${viol[id][0]}`);
process.exit(1);
})().catch(e => { console.error('ORACLE-ERR', e); process.exit(2); });
