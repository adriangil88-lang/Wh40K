'use strict';
// Boarding Actions (Wahapedia 11e «Boarding Action Rules»): Walls, Hatchways, Operating Hatchways, visibilidad a través de Hatchways,
// Engagement Range a través de Hatchways abiertos (2") y reglas de Pile-in / Consolidation. Los datos viven en scenario.walls / scenario.hatchways
// (segmentos {x1,y1,x2,y2}; Hatchway: {id, open}). scenario.boarding = true activa la modalidad.
const G = require('./geom'), U = require('./unit');
const segInter = (a, b, c, d) => { const o = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); const d1 = o(a, b, c), d2 = o(a, b, d), d3 = o(c, d, a), d4 = o(c, d, b); return (d1 * d2 < 0) && (d3 * d4 < 0); };
const hs = sc => (sc && sc.hatchways) || [];
const ptSeg = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy; let t = l2 ? ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2 : 0; t = Math.max(0, Math.min(1, t)); return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy)); };
const A = h => [h.x1, h.y1], B = h => [h.x2, h.y2];
// ¿el segmento p→q cruza un Wall o un Hatchway cerrado?
function blocks(p, q, sc, unit) {
  if (!sc || !(sc.walls || sc.hatchways)) return false;
  for (const w of sc.walls || []) if (segInter([p[0], p[1]], [q[0], q[1]], [w.x1, w.y1], [w.x2, w.y2])) return true;
  const bb = unit && unit.flags && unit.flags.baBreak;   // Unstoppable Brutes: atraviesa «un solo» Hatchway cerrado como si estuviera abierto
  const th = unit && unit.flags && unit.flags.baThroughHatch;   // Astral Predation: atraviesa ese Hatchway cerrado como si estuviera abierto (sigue cerrado)
  for (const h of hs(sc)) if (!h.open && h !== th && segInter([p[0], p[1]], [q[0], q[1]], A(h), B(h))) { if (bb && (!bb.h || bb.h === h)) { bb.h = h; continue; } return true; }
  return false;
}
// Walls, Hatchways cerrados: infranqueables; no se puede terminar un movimiento con la peana solapándolos ni en medio de un Hatchway abierto
function moveError(m, p, q, sc) {
  if (!sc || !sc.boarding) return null;
  if (sc.baBlocked && sc.baBlocked(q[0], q[1], m, p)) return `El modelo ${m.id} no puede entrar en el Inaccessible Area`;
  if (blocks(p, q, sc, m.unit) && !(m.unit && m.unit.flags && m.unit.flags.baGhostMove)) return `El modelo ${m.id} no puede atravesar un Wall o un Hatchway cerrado`;   // INSUBSTANTIAL ENTITIES y similares: atraviesa Walls y Hatchways cerrados (máx. 6")
  for (const w of sc.walls || []) if (ptSeg([q[0], q[1]], [w.x1, w.y1], [w.x2, w.y2]) < m.r - 1e-6) return `El modelo ${m.id} no puede terminar el movimiento solapando un Wall`;
  for (const h of hs(sc)) if (ptSeg([q[0], q[1]], A(h), B(h)) < m.r - 1e-6) return h.open ? `El modelo ${m.id} no puede terminar el movimiento con la peana en medio de un Hatchway abierto` : `El modelo ${m.id} no puede terminar el movimiento solapando un Hatchway cerrado`;
  return null;
}
// lado del Hatchway en que está un modelo (centro de la peana)
const side = (m, h) => Math.sign((h.x2 - h.x1) * (m.y - h.y1) - (h.y2 - h.y1) * (m.x - h.x1));
// «opposite sides»: la línea más corta entre ambos modelos atravesaría el Hatchway (esté abierto o no)
const opposite = (m, o, h) => segInter([m.x, m.y], [o.x, o.y], A(h), B(h));
const unitsWhollyOpposite = (u, v, h) => U.alive(u).length && U.alive(v).length && U.alive(u).every(m => U.alive(v).every(o => opposite(m, o, h)));
const dist = (m, h) => Math.max(0, ptSeg([m.x, m.y], A(h), B(h)) - m.r);
// Engagement Range a través de un Hatchway abierto: 2" en horizontal
function engagedThrough(m, o, sc) { if (sc && sc.baCross && sc.baCross(m, o)) return true; for (const h of hs(sc)) if (h.open && opposite(m, o, h) && G.hdist(m, o) <= 2 + 1e-9) return true; return false; }
// un Hatchway es visible para una unidad si desde alguno de sus modelos se traza una línea al Hatchway sin cruzar Walls ni Hatchways cerrados
function hatchVisibleTo(u, h, sc) { const mid = [(h.x1 + h.x2) / 2, (h.y1 + h.y2) / 2]; return U.alive(u).some(m => !blocks([m.x, m.y], mid, { ...sc, hatchways: hs(sc).filter(x => x !== h) })); }
const toughness = u => { const m = U.alive(u)[0]; return m ? (m.prof.T || 0) : 0; };


// ---- Measurement (Boarding Actions): no se puede medir a través de Walls ni Hatchways cerrados; se mide por el camino más corto que los rodea (infinito si no hay camino)
function obstacles(sc) { const o = []; for (const w of sc.walls || []) o.push([[w.x1, w.y1], [w.x2, w.y2]]); for (const h of hs(sc)) if (!h.open) o.push([A(h), B(h)]); return o; }
const _o3 = (p1, q1, r1) => (q1[0] - p1[0]) * (r1[1] - p1[1]) - (q1[1] - p1[1]) * (r1[0] - p1[0]);
const _onS = (p1, q1, r1) => Math.min(p1[0], q1[0]) - 1e-9 <= r1[0] && r1[0] <= Math.max(p1[0], q1[0]) + 1e-9 && Math.min(p1[1], q1[1]) - 1e-9 <= r1[1] && r1[1] <= Math.max(p1[1], q1[1]) + 1e-9;
const _incl = (a, b, c, d) => { const d1 = _o3(a, b, c), d2 = _o3(a, b, d), d3 = _o3(c, d, a), d4 = _o3(c, d, b); if (((d1 > 1e-12 && d2 < -1e-12) || (d1 < -1e-12 && d2 > 1e-12)) && ((d3 > 1e-12 && d4 < -1e-12) || (d3 < -1e-12 && d4 > 1e-12))) return true; return (Math.abs(d1) <= 1e-12 && _onS(a, b, c)) || (Math.abs(d2) <= 1e-12 && _onS(a, b, d)) || (Math.abs(d3) <= 1e-12 && _onS(c, d, a)) || (Math.abs(d4) <= 1e-12 && _onS(c, d, b)); };
const _crossObs = (a, b, obs) => { for (let k = 0; k < obs.length; k++) if (_incl(a, b, obs[k][0], obs[k][1])) return true; return false; };
// grafo de visibilidad estático (extremos de Walls/Hatchways cerrados): se recalcula solo cuando cambia el estado de los Hatchways
function pgraph(sc) {
  const sig = (sc.walls || []).length + ':' + hs(sc).map(h => (h.open ? 1 : 0)).join(''); if (sc._pg && sc._pg.sig === sig) return sc._pg;
  const obs = obstacles(sc), nodes = [], E = 0.02;
  for (const [c, d] of obs) { const l = Math.hypot(d[0] - c[0], d[1] - c[1]) || 1, ux = (d[0] - c[0]) / l, uy = (d[1] - c[1]) / l;
    for (const [pt, s] of [[c, -1], [d, 1]]) for (const k of [0, 1]) nodes.push([pt[0] + ux * E * s - uy * E * (k ? 1 : -1), pt[1] + uy * E * s + ux * E * (k ? 1 : -1)]); }
  const n = nodes.length, adj = Array.from({ length: n }, () => []);
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (!_crossObs(nodes[i], nodes[j], obs)) { const w = Math.hypot(nodes[i][0] - nodes[j][0], nodes[i][1] - nodes[j][1]); adj[i].push([j, w]); adj[j].push([i, w]); }
  Object.defineProperty(sc, '_pg', { value: { sig, obs, nodes, adj, memo: new Map() }, writable: true, configurable: true, enumerable: false }); return sc._pg;
}
function pathLen(p, q, sc) {
  const G_ = pgraph(sc), { obs, nodes, adj, memo } = G_, key = p[0].toFixed(3) + ',' + p[1].toFixed(3) + ',' + q[0].toFixed(3) + ',' + q[1].toFixed(3);
  if (memo.has(key)) return memo.get(key);
  let res;
  if (!_crossObs(p, q, obs)) res = Math.hypot(p[0] - q[0], p[1] - q[1]);
  else { const n = nodes.length, dist = new Array(n).fill(Infinity), done = new Array(n).fill(false), vq = new Array(n);
    for (let k = 0; k < n; k++) { if (!_crossObs(p, nodes[k], obs)) dist[k] = Math.hypot(p[0] - nodes[k][0], p[1] - nodes[k][1]); vq[k] = !_crossObs(nodes[k], q, obs); }
    for (let it = 0; it < n; it++) { let i = -1; for (let k = 0; k < n; k++) if (!done[k] && (i < 0 || dist[k] < dist[i])) i = k; if (i < 0 || dist[i] === Infinity) break; done[i] = true; for (const [k, w] of adj[i]) if (!done[k] && dist[i] + w < dist[k]) dist[k] = dist[i] + w; }
    res = Infinity; for (let k = 0; k < n; k++) if (vq[k] && dist[k] < Infinity) res = Math.min(res, dist[k] + Math.hypot(nodes[k][0] - q[0], nodes[k][1] - q[1])); }
  if (memo.size > 200000) memo.clear(); memo.set(key, res); return res;
}
function measure(m1, m2, d) { const sc = G.hooks.sc; if (!sc || !sc.boarding || !(sc.walls || sc.hatchways)) return d; const pl = pathLen([m1.x, m1.y], [m2.x, m2.y], sc); return pl === Infinity ? Infinity : Math.max(0, pl - m1.r - m2.r); }
G.hooks.measure = measure;
const tfOf = (g, u) => g.tf(u);

function install(P, T) {

  const ba = g => !!(g.scenario && g.scenario.boarding);
  const inEZ = (m, z) => (m.x >= z.x - 1e-9 && m.x <= z.x + z.w + 1e-9 && m.y >= z.y - 1e-9 && m.y <= z.y + z.h + 1e-9);
  const zoneOf = (m, z) => z.poly ? ptInPoly([m.x, m.y], z.poly) : inEZ(m, z);
  const ptInPoly = (p, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  const zoneUnits = (g, z, except) => g.units.filter(x => x !== except && x.location === 'battlefield' && U.alive(x).some(m => zoneOf(m, z)));
  // Arranque (Boarding Actions): Movimiento máx. 9", sin Scouts (el vuelo ya se quita en unit.js)
  P.boardingStart = function () { this.formBoardingSquads(); for (const u of this.units) for (const m of u.models) { if (m.prof && m.prof.M > 9) m.prof = { ...m.prof, M: 9 }; if (m.mods) delete m.mods.scouts; } this.guardReturns(); };
  // Form Boarding Squads: cada unidad con Starting Strength 10 se divide en dos de 5 (coste en puntos: mitad, redondeado hacia arriba)
  P.formBoardingSquads = function () {
    const bd = require('./boarding_det'); if (!this._baAdapted) { this._baAdapted = true; bd.applyAdaptations(this); } bd.formSquads(this);   // destacamentos BA: Rules Adaptations + Forming Boarding Squads
    for (const u of this.units.slice()) { if (U.alive(u).length !== 10 || (u.startingStrength || 10) !== 10 || u.flags.splitOnce) continue;
      const pts = u.points != null ? u.points : (u.pts != null ? u.pts : null), nu = this.splitUnit(u);
      if (pts != null && nu) { const h = Math.ceil(pts / 2); for (const x of [u, nu]) { if (u.points != null) x.points = h; else x.pts = h; } } }
    require('./boarding_det').afterSquads(this);
  };
  // Entry Zones: scenario.entryZones = [{id, owner, x,y,w,h | poly}]
  P.entryZones = function (p) { return ((this.scenario && this.scenario.entryZones) || []).filter(z => (p == null || z.owner === p) && !((z.deployOnly || z.underdog) && this.battleStarted) && !(this.baEZAllowed && !this.baEZAllowed(z))); };
  P.boardingOverlapError = function (u) { for (const m of U.alive(u)) { const e = moveError(m, [m.x, m.y], [m.x, m.y], this.scenario); if (e) return e.replace('terminar el movimiento', 'colocarse'); } return null; };
  P.boardingZoneOccupied = function (z) { return zoneUnits(this, z).length > 0; };
  const zCentre = z => z.poly ? [z.poly.reduce((s, q) => s + q[0], 0) / z.poly.length, z.poly.reduce((s, q) => s + q[1], 0) / z.poly.length] : [z.x + z.w / 2, z.y + z.h / 2];
  const whollyIn = (m, z) => z.poly ? zoneOf(m, z) && minEdge(m, z.poly) >= 0 && edgeClear(m, z.poly) : (m.x - m.r >= z.x - 1e-9 && m.x + m.r <= z.x + z.w + 1e-9 && m.y - m.r >= z.y - 1e-9 && m.y + m.r <= z.y + z.h + 1e-9);
  const edgeClear = (m, poly) => { for (let i = 0; i < poly.length; i++) if (ptSeg([m.x, m.y], poly[i], poly[(i + 1) % poly.length]) < m.r - 1e-9) return false; return true; };
  // plan "lo más cerca del centro posible" (empaquetado hexagonal de dentro hacia fuera)
  P.ezCentrePlan = function (u, z) {
    const ms = U.alive(u), rr = Math.max(...ms.map(m => m.r || 0.6)), d = 2 * rr + 0.05, [cx, cy] = zCentre(z), pts = [];
    for (let i = -25; i <= 25; i++) for (let j = -25; j <= 25; j++) pts.push([cx + (i + (j & 1 ? 0.5 : 0)) * d, cy + j * d * 0.866]);
    pts.sort((p, q) => Math.hypot(p[0] - cx, p[1] - cy) - Math.hypot(q[0] - cx, q[1] - cy));
    const order = ms.slice().sort((p, q) => (q.r || 0) - (p.r || 0));
    return { models: order.map((m, k) => ({ id: m.id, x: pts[k][0], y: pts[k][1] })), centre: [cx, cy] };
  };
  P.ezFits = function (u, z) { const R = this.ezCentrePlan(u, z), by = new Map(U.alive(u).map(m => [m.id, m])); return R.models.every(q => whollyIn({ x: q.x, y: q.y, r: by.get(q.id).r || 0.6 }, z)); };
  P.ezFree = function (p, u) {   // ¿hay una Entry Zone propia con hueco para esta unidad? (despliegue: 1 no-CHARACTER + 1 CHARACTER por zona; batalla: zona sin unidades)
    const isC = U.alive(u).some(m => U.modelKw(m).includes('CHARACTER'));
    const alone = z => { const dep = (z._deployed || []).filter(x => x !== u && U.alive(x).length); return u.flags.baEZAlone ? !dep.length && (this.phase === 'deploy' || !this.battleStarted || !this.boardingZoneOccupied(z)) : !dep.some(x => x.flags.baEZAlone); };   // «no other units can be set up within the same Entry Zone» (BA Rules Adaptations)
    return this.entryZones(p).filter(alone).filter(z => this.phase === 'deploy' || !this.battleStarted ? !(z._deployed || []).some(x => x !== u && U.alive(x).length && U.alive(x).some(m => U.modelKw(m).includes('CHARACTER')) === isC) : !this.boardingZoneOccupied(z));
  };
  P.boardingSetUpError = function (u, o = {}) {
    if (!ba(this)) return null; const zs = this.entryZones(u.owner); if (!zs.length) return null;
    const alive = U.alive(u), inf = alive.every(m => (m.mods && m.mods.infiltrators) || U.modelKw(m).includes('INFILTRATORS') || (u.flags && u.flags.infiltrators));
    let z = zs.find(z => alive.every(m => whollyIn(m, z) || (o.deploy && inf && ezDist(m, z) <= 6 + 1e-9)));
    if (!z) {   // «si no cabe íntegramente en la Entry Zone, todos sus modelos se colocan lo más cerca posible del centro»
      const cx = alive.reduce((s, m) => s + m.x, 0) / alive.length, cy = alive.reduce((s, m) => s + m.y, 0) / alive.length;
      const cz = zs.slice().sort((p, q) => Math.hypot(zCentre(p)[0] - cx, zCentre(p)[1] - cy) - Math.hypot(zCentre(q)[0] - cx, zCentre(q)[1] - cy))[0];
      if (!this.ezFits(u, cz)) { const R = this.ezCentrePlan(u, cz), Rmax = Math.max(...R.models.map(q => Math.hypot(q.x - R.centre[0], q.y - R.centre[1]))); if (alive.every(m => Math.hypot(m.x - R.centre[0], m.y - R.centre[1]) <= Rmax + 0.25)) z = cz; } }
    if (!z) return 'Boarding Actions: la unidad debe quedar íntegramente dentro de una de tus Entry Zones (o, si no cabe, lo más cerca posible de su centro)';
    if (o.deploy) { const isC = alive.some(m => U.modelKw(m).includes('CHARACTER')); const n = (z._deployed ||= []).filter(x => x !== u && U.alive(x).length);
      if (n.some(x => U.alive(x).some(m => U.modelKw(m).includes('CHARACTER')) === isC)) return 'Boarding Actions: máximo una unidad no-CHARACTER y una CHARACTER por Entry Zone al desplegar'; u._ezPending = z; }
    else if (zoneUnits(this, z, u).length) return 'Boarding Actions: no se puede colocar una unidad en una Entry Zone en la que ya hay otra unidad';
    return null;
  };
  const ezDist = (m, z) => { if (z.poly) return zoneOf(m, z) ? 0 : 0.0 + minEdge(m, z.poly); const dx = Math.max(z.x - m.x, 0, m.x - (z.x + z.w)), dy = Math.max(z.y - m.y, 0, m.y - (z.y + z.h)); return Math.max(0, Math.hypot(dx, dy) - m.r); };
  const minEdge = (m, poly) => { let b = Infinity; for (let i = 0; i < poly.length; i++) { const a = poly[i], c = poly[(i + 1) % poly.length]; b = Math.min(b, ptSeg([m.x, m.y], a, c)); } return Math.max(0, b - m.r); };
  P.ezCommit = function (u) { if (u._ezPending) { (u._ezPending._deployed ||= []).push(u); delete u._ezPending; } };
  // Tactical Manoeuvres (inicio de la fase de Disparo)
  P.tacticalManoeuvres = async function (p) {
    if (!ba(this)) return; for (const x of this.bf(p)) { x.flags.baSSPrev = !!x.flags.baSSCur; x.flags.baSSCur = false; }   // Secure Site de «tu Shooting phase anterior»
    const allowedTM = u => { const f = this.tf(u); let al = null; if (f.advanced) al = u.flags.baTMAdv || []; if (f.fellBack) { const b = u.flags.baTMFB || []; al = al ? al.filter(x => b.includes(x)) : b; } return al; };   // BA: Unnatural Energies / Musk of Torpidity / Void Combat Discipline (Manoeuvres permitidas tras Advance/Fall Back)
    const cand = this.bf(p).filter(u => { const f = this.tf(u); const al = allowedTM(u); return !u.flags.battleShocked && !this.engaged(u) && (al === null || al.length) && ((!f.setUp && !f.arrivedNow) || u.flags.baSeedOK); });
    const used = new Set();
    for (;;) {
      const units = cand.filter(u => !used.has(u)); if (!units.length) return;
      const u = await this.ask('tacticalUnit', p, { units, optional: true }, () => null); if (!u || !units.includes(u)) return; used.add(u); await this.offerStratagemWindow('tactical.selected', 1 - p, { active: p, mover: u }); if (this.tf(u).baTMBlocked) { await this.notify(`${u.name}: no puede realizar esa Tactical Manoeuvre ni otra este turno.`, p); continue; }   // Growing Dread
      const dual = !!(this.baTMDual && this.baTMDual(u, p)), prevModes = (u.flags.baTMModes && u.flags.baTMModes.t === this.turn) ? u.flags.baTMModes.m : [];
      if (this.baTMGate && !(await this.baTMGate(u, p))) continue;   // BA Inescapable Corruption
      const opts = this.baGravity && this.baGravity() ? [] : ['Set to Defend', 'Set Overwatch'];   // Gravitational Systems: sin Set to Defend ni Set Overwatch
      const bl = (U.unitKeywords(u).has('BATTLELINE') || u.flags.baBattleline || !!this.scenario.secureAny) && !u.flags.baNoSecure, objs = this.objectivesInRange(u).filter(o => o.controller === p && o.secured !== p && !o.noSecure && (bl || o.secureAny));
      if (objs.length) opts.unshift('Secure Site');
      if (this.baMissionManoeuvres) opts.push(...this.baMissionManoeuvres(u, p));
      { const al = allowedTM(u); if (al) for (let i = opts.length - 1; i >= 0; i--) if (!al.includes(opts[i])) opts.splice(i, 1); }
      if (prevModes.length) for (let i = opts.length - 1; i >= 0; i--) if (prevModes.includes(opts[i]) || !['Secure Site', 'Set Overwatch'].includes(opts[i])) opts.splice(i, 1);
      if (!opts.length) continue;
      const mode = await this.ask('tacticalManoeuvre', p, { unit: u, options: opts }, () => opts[0]); if (!mode || !opts.includes(mode)) continue;
      const f = this.tf(u); f.noShoot = true; f.noCharge = true; f.tacticalManoeuvre = mode; u.flags.baTMModes = { t: this.turn, m: [...prevModes, mode] }; if (dual && !prevModes.length && ['Secure Site', 'Set Overwatch'].includes(mode)) used.delete(u); if (this.baManoeuvreSet) await this.baManoeuvreSet(u, p, mode);
      if (mode === 'Set to Defend') u.flags.setToDefend = true;
      if (mode === 'Set Overwatch') u.flags.boardingOverwatch = this.turn;
      if (mode === 'Secure Site') { const o = objs.length > 1 ? await this.ask('selectObjective', p, { options: objs }, () => objs[0]) : objs[0]; (u.flags.secureSite = o); u.flags.baSecureSiteTurn = this.turn; u.flags.baSSCur = true; }
      if (mode === 'Secure Site' && u.flags.baImperialInsights && u.flags.secureSite) { const o = u.flags.secureSite; delete u.flags.secureSite; o.secured = p; await this.notify(`Imperial Insights: ${o.name || o.id} queda Secured de inmediato; ${u.name} puede hacer un movimiento Normal de hasta D6".`, p); const d = this.dice.d6(); await this.notify(`Imperial Insights: D6 = ${d}"`, p); const f0 = this.tf(u), keep = { moved: f0.moved, advanced: f0.advanced, fellBack: f0.fellBack }; await this.runMove(u, p, 'normal', { maxFor: () => d, passMVEnemies: true, after: () => (this.engagedNoAir && this.engagedNoAir(u).length) ? 'Tras mover, la unidad debe estar sin enganchar' : null }, { mode: 'normal', skies: false }); Object.assign(this.tf(u), keep); }
      await this.notify(`Maniobra táctica: ${u.name} → ${mode}. No podrá disparar ni declarar cargas este turno.`, p);
    }
  };
  P.boardingStartOfCommand = async function (p) {
    if (!ba(this)) return;
    for (const u of this.units) if (u.owner === p) { delete u.flags.setToDefend; const o = u.flags.secureSite;
      if (o) { delete u.flags.secureSite; if (!u.flags.battleShocked && U.alive(u).length && this.objectivesInRange(u).includes(o) && o.controller === p) { o.secured = p; await this.notify(`Secure Site: ${o.name || o.id} queda Secured para el jugador ${p + 1}.`, p); } } }
  };
  // Overwatch: justo después de colocar una unidad enemiga o al terminar su movimiento/declarar carga/abrir un Hatchway
  P.boardingOverwatch = async function (target, p) {
    if (!ba(this)) return; const opp = 1 - p;
    for (const w of this.bf(opp)) { if (!w.flags.boardingOverwatch || U.alive(w).length === 0 || this.engaged(w)) continue; if (this.turn !== w.flags.boardingOverwatch + 1) continue; if (w.flags.baNoOwTurn === this.turn) continue; if (w.flags.baNoFireOW) continue; if (target.flags.baNoOverwatchAt) continue;   // BA Xeno-Terror
      const used = (w.flags._owUsed ||= new Set()); if (used.has(this.turn)) continue;
      if (!(await this.ask('useOverwatchBA', opp, { unit: w, target }, () => true))) continue; used.add(this.turn);
      await this.offerStratagemWindow('overwatch.selected', p, { active: p, unit: target, overwatcher: w });   // Shocking Onslaught
      { let blocked = false; for (const op of require('./effects').effectsOn(this, target, 'def.owLd')) { const d = this.dice.twoD6() + op.mod, r = U.leadershipRoll(w, { twoD6: () => d }); await this.notify(`Shocking Onslaught: test de Liderazgo de ${w.name} ${r.roll} → ${r.success ? 'superado' : 'fallado: no puede disparar Overwatch contra ' + target.name + ' esta fase'}.`, p); if (!r.success) { blocked = true; break; } } if (blocked) continue; }
      if (this.baOverwatchBlocked && await this.baOverwatchBlocked(w, target, opp)) continue;   // BA Guerrilla Ambushers
      if (this.snapShoot) await this.snapShoot(w, opp, { onlyTarget: target, boarding: true }); }
  };
  P.unitHatchDist = function (u, h) { return Math.min(Infinity, ...U.alive(u).map(m => dist(m, h))); };   // distancia de la unidad al Hatchway (borde de peana)
  P.boardingClearOverwatch = function (p) { for (const u of this.units) if (u.owner === p) delete u.flags.boardingOverwatch; };
  P.objectivesInRange = function (u) { const sc = this.scenario; return (sc.objectives || []).filter(o => U.alive(u).some(m => T.inRange(m, o, sc))); };
  P.boardingTurnCheckA = async function () {   // ventana 'objective.seize': «when an enemy unit attempts to Seize an objective marker you have Secured» (Infestation / Horrifying Form)
    const sc = this.scenario; if (this.offerStratagemWindow) for (const o of sc.objectives || []) { if (o.secured == null || (o.secureHold && o.secureHold.valid(o))) continue; const { lv } = T.controlLevels(o, this.units, sc); if (lv[1 - o.secured] > lv[o.secured]) await this.offerStratagemWindow('objective.seize', o.secured, { obj: o, active: this.active }); }
    this.boardingTurnCheck(); };
  P.boardingTurnCheck = function () { const sc = this.scenario; for (const o of sc.objectives || []) o._turnEval = true; this.updateObjectives(); for (const o of sc.objectives || []) delete o._turnEval; };

  // Battlefield Command (Boarding Actions): la unidad Bodyguard se trata como liderada por ese Leader (enlace virtual) hasta el inicio de tu próxima fase de Mando
  // Battlefield Command: «Select one of your Leader unit's Leader abilities» (las que empiezan por «While this model/unit is leading a unit»); solo esa habilidad se aplica al Bodyguard
  const leaderAbils = l => ((l.sheet && l.sheet.rules && l.sheet.rules.abilities) || []).filter(a => /^while this (?:model|unit) is leading a unit/i.test(String(a.text || '').trim())).map(a => a.name);
  P.battlefieldCommand = async function (body, p) {
    const SM = require('./strat'); const ls = SM.baLeaderOf(this, p, body).filter(l => !(l.flags._bcFrom === this.turn) && leaderAbils(l).length); if (!ls.length) return false;
    const l = ls.length > 1 ? (await this.ask('battlefieldCommandLeader', p, { unit: body, units: ls, options: ls }, () => ls[0])) || ls[0] : ls[0];
    const names = [...new Set(leaderAbils(l))]; const ab0 = names.length > 1 ? await this.ask('battlefieldCommandAbility', p, { unit: body, leader: l, options: names }, () => names[0]) : names[0], abil = names.includes(ab0) ? ab0 : names[0];
    const g = this, comp = { role: 'leader', virtual: true, abil, models: [], keywords: [] }, NOUNIT = { name: '—', owner: -1, models: [], flags: {}, components: [], location: 'gone', keywords: [] };
    Object.defineProperty(comp, 'unit', { enumerable: true, get() { return g._leadCtx && g._leadCtx !== abil ? NOUNIT : l; } });
    (body.components ||= []).push(comp); body.flags.bcLink = l; body.flags.bcLock = this.turn;
    await this.trigger('leaderLink'); await this.notify(`Battlefield Command: ${body.name} se trata como liderada por ${l.name} solo para la habilidad «${abil}», hasta el inicio de tu próxima fase de Mando.`, p); return true;
  };
  P.boardingExpireBC = async function (p) {
    let ch = false; for (const u of this.units) if (u.owner === p && u.flags.bcLink) { u.components = (u.components || []).filter(c => !c.virtual); delete u.flags.bcLink; delete u.flags.bcLock; ch = true; }
    if (ch) await this.trigger('leaderLink');
  };
  // Returning Destroyed Models: máximo un modelo devuelto por unidad y ronda de batalla
  P.guardReturns = function () {
    const g = this;
    for (const u of this.units) for (const m of u.models) { if (m._retGuard) continue; let v = !!m.destroyed; m._retGuard = true;
      Object.defineProperty(m, 'destroyed', { enumerable: true, configurable: true, get() { return v; }, set(nv) {
        if (v && !nv && ba(g) && !(u.flags && u.flags.baReturnExempt)) {   // devolución de un modelo destruido: máx. 1 por unidad y ronda de batalla
          const r = ((m.unit || u).flags._retRound ||= {}), k = g.round;
          if (r[k]) { const snap = { wounds: m.wounds, onBattlefield: m.onBattlefield, pendingRemoval: m.pendingRemoval, x: m.x, y: m.y, z: m.z }; v = false; Promise.resolve().then(() => { v = true; Object.assign(m, { onBattlefield: false, pendingRemoval: false }); g.notify && g.notify(`Boarding Actions: no se puede devolver más de un modelo a ${(m.unit || u).name} por ronda de batalla.`, (m.unit || u).owner); }); return; }
          r[k] = true; }
        v = nv; } }); }
  };
  P.boardingReturnAllowed = function (u) { if (!ba(this)) return true; const k = this.round; const r = (u.flags._retRound ||= {}); if (r[k]) return false; r[k] = true; return true; };
  P.boardingInstall = function () {
    if (!ba(this) || this._baInstalled) return; this._baInstalled = true;
    this.boardingStart(); require('./boarding_rules').install(this);
    this.on('startOfTurn', async () => { this._baTurnPos = new Map(); for (const u of this.units) for (const m of U.alive(u)) this._baTurnPos.set(m.id, { x: m.x, y: m.y }); await this.boardingTurnCheckA(); }); this.on('endOfTurn', async () => this.boardingTurnCheckA());
    this.on('startOfCommand', async (g, p) => { await this.boardingExpireBC(p); await this.boardingStartOfCommand(p);  });
    this.on('startOfPhase', async (g, ph, p) => { if (ph === 'shooting') await this.tacticalManoeuvres(p); });
    this.on('unitMoved', async (g, u, type) => { if (u.owner === this.active) await this.boardingOverwatch(u, u.owner); });
    this.on('chargeTargetsSelected', async (g, u, ts, p) => { await this.boardingOverwatch(u, p); });
    this.on('unitSetUp', async (g, u, p) => { await this.ezCommit(u); if (this.phase !== 'deploy') await this.boardingOverwatch(u, p); });
    this.on('hatchwayOpened', async (g, u, h, p) => { u.flags.baOpenedHatch = { h, turn: g.turn }; await this.boardingOverwatch(u, p); });   // No Obstacle: Hatchway abierto por la unidad este turno
  };
  P.hatchways = function () { return hs(this.scenario); };
  P.baZoneMates = function (u) { const zs = ((this.scenario && this.scenario.entryZones) || []).filter(z => U.alive(u).some(m => zoneOf(m, z))); return this.units.filter(x => x !== u && x.owner === u.owner && x.location === 'battlefield' && U.alive(x).length && zs.some(z => U.alive(x).some(m => zoneOf(m, z))));   // unidades amigas en la misma Entry Zone
  };
  // Reglas de Pile-in / Consolidation en Boarding Actions
  P.boardingGuard = function (u, spec, kind) {
    const sc = this.scenario; if (!sc || !sc.boarding) return;
    const enemies = this.enemies(u.owner).filter(e => e.location === 'battlefield' && U.alive(e).length);
    const env0 = this.env(), env = u.flags.baPileVisAll ? Object.assign({}, env0, { allModels: [], scenario: Object.assign({}, env0.scenario, { walls: [] }) }) : env0;   // Inescapable Vengeance: ignora Walls y otros modelos para saber qué enemigos son visibles
    const visibleTo = e => U.alive(u).some(m => U.alive(e).some(o => T.visible(m, o, env)));
    const vis = new Set(enemies.filter(visibleTo)); let sweep = null;
    if (kind === 'consolidate' && u.flags.sweepAmbush) { const cl = enemies.slice().sort((a, b) => this.unitDist(u, a) - this.unitDist(u, b))[0]; if (cl && !vis.has(cl)) sweep = cl; }   // Sweeping Ambush
    const prev = spec.after;
    spec.after = () => { const e = prev ? prev() : null; if (e) return e; const bad = this.engagedWith(u).find(x => !vis.has(x) && x !== sweep); return bad ? `Boarding Actions: no puede terminar el movimiento en Engagement Range de ${bad.name}, que no era visible para la unidad al empezar` : null; };
  };
  // Operate Hatchway: al final de Move Units, cada unidad no enganchada puede intentar operar un Hatchway a 1"
  P.operateHatchways = async function (p, when = 'end') {
    const sc = this.scenario; if (!sc || !sc.boarding || !hs(sc).length) return;
    const used = (this._hatchUsed ||= {}), key = this.round + ':' + this.turn; if (used._k !== key) { for (const k of Object.keys(used)) delete used[k]; used._k = key; }   // «cannot attempt to operate more than one Hatchway per turn»
    const un = { has: u => !!used[u.id], add: u => { used[u.id] = 1; } };
    for (;;) {
      const opts = []; for (const u of this.mine(p)) { if (un.has(u) || u.location !== 'battlefield' || !U.alive(u).length || this.engaged(u)) continue; if (when === 'start' && !(u.flags && u.flags.expertBreacher)) continue;  /* Expert Breacher: también al inicio de Move Units */ for (const h of hs(sc)) if (!(this.baHatchError && this.baHatchError(h, u, p)) && (U.alive(u).some(m => dist(m, h) <= 1 + 1e-9) || (when === 'end' && u.flags.baOpReach && U.alive(u).includes(u.flags.baOpReach.bm) && dist(u.flags.baOpReach.bm, h) <= u.flags.baOpReach.d + 1e-9 && hatchVisibleTo({ models: [u.flags.baOpReach.bm] }, h, sc)))) opts.push({ unit: u, hatch: h, id: u.id + ':' + (h.id || ''), name: `${u.name} → ${h.open ? 'cerrar' : 'abrir'} Hatchway ${h.id || ''}` }); }
      if (!opts.length) return;
      const c = await this.ask('operateHatchway', p, { options: opts }, () => null); if (!c || !opts.includes(c)) return;
      un.add(c.unit); { const rr = c.unit.flags.baOpReach, far = !!(rr && !U.alive(c.unit).some(m => dist(m, c.hatch) <= 1 + 1e-9)); await this.operateHatchway(c.unit, p, c.hatch, far ? { bearerT: (rr.bm.prof.T || 0) } : {}); }
    }
  };
  P.hatchSameSide = function (u, h) { return !U.alive(u).some(m => U.alive(u).some(o => opposite(m, o, h))); };
  P.hatchOppositeEnemies = function (u, h) { return this.units.filter(e => e.owner !== u.owner && e.location === 'battlefield' && U.alive(e).length && U.alive(e).some(t => U.alive(u).some(m => opposite(m, t, h)))); };
  // Operar un Hatchway durante un movimiento Normal (BA Unerring Strike / Beseechment Codes)
  P.baMoveHatchBefore = async function (u, p, spec) {
    const cfg = u.flags.baMoveHatch, sc = this.scenario; if (!cfg || !ba(this) || this.phase !== 'movement' || u.owner !== p) return null;
    const used = (this._hatchUsed ||= {}); if (used[u.id]) return null;
    const clear = h => !this.units.some(e => e.owner !== p && e.location === 'battlefield' && U.alive(e).some(m => dist(m, h) <= 1 + 1e-9));
    const cand = hs(sc).filter(h => !h.open && clear(h) && U.alive(u).some(m => dist(m, h) <= Math.max(0, spec.maxFor(m) - (cfg.reduce || 0)) + 1 + 1e-9)); if (!cand.length) return null;
    const c = await this.ask('selectAbilityMode', p, { options: ['No intentar', 'Intentar operar un Hatchway cerrado durante el movimiento'], reason: cfg.name }, () => 'No intentar'); if (!String(c).startsWith('Intentar')) return null;
    if (cfg.reduce) { const old = spec.maxFor; spec.maxFor = m => Math.max(0, old(m) - cfg.reduce); }
    return { cand };
  };
  P.baHatchesMovedThrough = function (u, starts) {   // Hatchways abiertos atravesados por algún modelo de la unidad en este movimiento (trayectoria recta)
    const sc = this.scenario; return hs(sc).filter(h => h.open && [...starts].some(([m, s0]) => U.alive(u).includes(m) && segInter([s0.x, s0.y], [m.x, m.y], A(h), B(h))));
  };
  P.baMoveHatchAfter = async function (u, p, starts, b) {
    const used = (this._hatchUsed ||= {}); used[u.id] = 1;   // «cannot operate a Hatchway again this turn»
    const reach = b.cand.filter(h => [...starts].some(([m, s0]) => { if (!U.alive(u).includes(m)) return false; for (let i = 0; i <= 12; i++) { const k = i / 12; if (dist({ ...m, x: s0.x + (m.x - s0.x) * k, y: s0.y + (m.y - s0.y) * k }, h) <= 1 + 1e-9) return true; } return false; }));
    if (!reach.length) { await this.notify(`${u.name}: no pasó a 1" de ningún Hatchway cerrado; no puede operarlo.`, p); return; }
    let h = reach[0]; if (reach.length > 1) { const names = reach.map((x, i) => 'Hatchway ' + (x.id ?? i)), c = await this.ask('selectAbilityMode', p, { options: names, reason: 'Hatchway a operar' }, () => names[0]); h = reach[Math.max(0, names.indexOf(c))]; }
    await this.operateHatchway(u, p, h);
  };
  P.baHatchSide = function (pt, h) { const a = A(h), c = B(h); return Math.sign((c[0] - a[0]) * (pt.y - a[1]) - (c[1] - a[1]) * (pt.x - a[0])); };   // lado del Hatchway en el que está un punto (Breach and Clear)
  P.baOpposite = function (m, o, h) { return opposite(m, o, h); };
  P.baHatchDist = function (m, h) { return dist(m, h); };   // distancia de un modelo a un Hatchway (Monstrous Momentum)
  P.hatchesNear = function (u, d) { return hs(this.scenario).filter(h => U.alive(u).some(m => dist(m, h) <= d + 1e-9)); };
  P.operateHatchway = async function (u, p, h, opts = {}) {
    const sc = this.scenario, opp = 1 - p;
    const blockers = (opts.explicit || (u.flags && u.flags.baNoPrevent)) ? [] : this.units.filter(e => e.owner === opp && e.location === 'battlefield' && U.alive(e).length && U.alive(e).some(m => dist(m, h) <= 1 + 1e-9) && U.alive(e).some(m => U.alive(u).some(o => opposite(m, o, h))));
    for (const f of (this.baExtraBlockers || [])) for (const x of (f(u, h, p) || [])) if (!blockers.includes(x)) blockers.push(x);   // Remote Lockdown: el portador puede intentar impedirlo como si estuviera a 1"
    let prevented = false;
    if (!h.open && !opts.explicit) await this.offerStratagemWindow('hatchway.attempt', p, { unit: u, hatchway: h, active: p });   // Seeping Corrosion: «attempts to open a Hatchway»
    if (this.baHatchRoll && !(await this.baHatchRoll(u, h, p))) return false;
    if (blockers.length) { const c = await this.ask('preventHatchway', opp, { hatch: h, units: blockers }, () => blockers[0]);
      if (c && blockers.includes(c)) { let a, b; do { a = this.dice.d6() + (opts.bearerT != null ? opts.bearerT : toughness(u)) + ((this.baHatchRollBonus && this.baHatchRollBonus[p] && this.baHatchRollBonus[p](u)) || 0); b = this.dice.d6() + toughness(c) + ((this.baHatchRollBonus && this.baHatchRollBonus[c.owner] && this.baHatchRollBonus[c.owner](c)) || 0); } while (a === b);
        await this.notify(`Hatchway ${h.id || ''}: tirada enfrentada ${u.name} ${a} contra ${c.name} ${b}.`, p); { const side = a < b && u.flags.baHatchRR ? 'a' : (b < a && c.flags.baHatchRR ? 'b' : null); if (side) { const who = side === 'a' ? p : c.owner, un = side === 'a' ? u : c; const yes = await this.ask('selectAbilityMode', who, { options: ['No repetir', 'Repetir mi resultado'], reason: 'Swollen with Power: repetir tu resultado en la tirada enfrentada' }, () => 'Repetir mi resultado'); if (String(yes).startsWith('Repetir')) { const nv = this.dice.d6() + toughness(un) + ((this.baHatchRollBonus && this.baHatchRollBonus[who] && this.baHatchRollBonus[who](un)) || 0); await this.notify(`Swollen with Power: ${un.name} repite su resultado → ${nv}.`, who); if (side === 'a') a = nv; else b = nv; while (a === b) { a = this.dice.d6() + (opts.bearerT != null ? opts.bearerT : toughness(u)) + ((this.baHatchRollBonus && this.baHatchRollBonus[p] && this.baHatchRollBonus[p](u)) || 0); b = this.dice.d6() + toughness(c) + ((this.baHatchRollBonus && this.baHatchRollBonus[c.owner] && this.baHatchRollBonus[c.owner](c)) || 0); } } } } if (a < b && this.baHatchReroll && this.baHatchReroll[p] && this.baHatchReroll[p].h === h && this.baHatchReroll[p].turn === this.turn) { const yes = await this.ask('selectAbilityMode', p, { options: ['No repetir', 'Repetir mi resultado'], reason: 'Seeping Corrosion: repetir tu resultado en la tirada enfrentada' }, () => 'Repetir mi resultado'); if (String(yes).startsWith('Repetir')) { const a2 = this.dice.d6() + toughness(u) + ((this.baHatchRollBonus && this.baHatchRollBonus[p] && this.baHatchRollBonus[p](u)) || 0); await this.notify(`Seeping Corrosion: ${u.name} repite su resultado: ${a} → ${a2}.`, p); a = a2; while (a === b) { a = this.dice.d6() + (opts.bearerT != null ? opts.bearerT : toughness(u)) + ((this.baHatchRollBonus && this.baHatchRollBonus[p] && this.baHatchRollBonus[p](u)) || 0); b = this.dice.d6() + toughness(c) + ((this.baHatchRollBonus && this.baHatchRollBonus[c.owner] && this.baHatchRollBonus[c.owner](c)) || 0); } } }
        prevented = b > a; } }
    if (prevented) { await this.notify(`Hatchway ${h.id || ''}: ${u.name} no consigue operarlo.`, p); return false; }
    return h.open ? this.closeHatch(h, p) : this.openHatch(h, p, u);
  };
  P.closeHatch = async function (h, p) {
    if (h.noClose) { await this.notify(`Hatchway ${h.id || ''}: no puede cerrarse (Brutal Entrance).`, p); return false; }
    for (const x of this.units) if (x.location === 'battlefield' && U.alive(x).some(m => U.alive(x).some(o => opposite(m, o, h)))) { await this.notify(`Hatchway ${h.id || ''}: no puede cerrarse, hay modelos de la misma unidad a ambos lados.`, p); return false; }
    h.open = false; await this.notify(`Hatchway ${h.id || ''}: cerrado.`, p); return true;
  };
  P.baBreakFinish = async function (u, p, ok, starts) {   // Unstoppable Brutes: el Hatchway atravesado queda abierto y no puede cerrarse más
    const bb = u.flags.baBreak; if (!bb || !bb.h) return; const h = bb.h; bb.h = null;
    if (!ok || h.open || (starts && ![...starts].some(([m, s0]) => U.alive(u).includes(m) && segInter([s0.x, s0.y], [m.x, m.y], A(h), B(h))))) return; h.noClose = true; await this.notify(`${u.name} atraviesa el Hatchway ${h.id || ''}: queda abierto y no puede cerrarse el resto de la batalla.`, p); await this.openHatch(h, p, u);
  };
  P.openHatch = async function (h, p, u) {
    h.open = true; await this.notify(`Hatchway ${h.id || ''}: abierto.`, p);
    if (u) { this.tf(u).hatchOpenedNoCharge = true;   // las unidades que quedan en Engagement Range serán elegibles para luchar, pero ninguna cuenta como que ha cargado
      await this.trigger('hatchwayOpened', u, h, p); await this.offerStratagemWindow('hatchway.opened', p, { unit: u, hatchway: h, active: p }); await this.offerStratagemWindow('hatchway.opened', 1 - p, { unit: u, hatchway: h, active: p }); } // Predatory Pounce: reacción del oponente
    return true;
  };
}
module.exports = { blocks, moveError, side, opposite, unitsWhollyOpposite, dist, engagedThrough, hatchVisibleTo, install, segInter };
