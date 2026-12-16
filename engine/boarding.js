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
function blocks(p, q, sc) {
  if (!sc || !(sc.walls || sc.hatchways)) return false;
  for (const w of sc.walls || []) if (segInter([p[0], p[1]], [q[0], q[1]], [w.x1, w.y1], [w.x2, w.y2])) return true;
  for (const h of hs(sc)) if (!h.open && segInter([p[0], p[1]], [q[0], q[1]], A(h), B(h))) return true;
  return false;
}
// Walls, Hatchways cerrados: infranqueables; no se puede terminar un movimiento con la peana solapándolos ni en medio de un Hatchway abierto
function moveError(m, p, q, sc) {
  if (!sc || !sc.boarding) return null;
  if (blocks(p, q, sc)) return `El modelo ${m.id} no puede atravesar un Wall o un Hatchway cerrado`;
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
function engagedThrough(m, o, sc) { for (const h of hs(sc)) if (h.open && opposite(m, o, h) && G.hdist(m, o) <= 2 + 1e-9) return true; return false; }
// un Hatchway es visible para una unidad si desde alguno de sus modelos se traza una línea al Hatchway sin cruzar Walls ni Hatchways cerrados
function hatchVisibleTo(u, h, sc) { const mid = [(h.x1 + h.x2) / 2, (h.y1 + h.y2) / 2]; return U.alive(u).some(m => !blocks([m.x, m.y], mid, { ...sc, hatchways: hs(sc).filter(x => x !== h) })); }
const toughness = u => { const m = U.alive(u)[0]; return m ? (m.prof.T || 0) : 0; };


// ---- Measurement (Boarding Actions): no se puede medir a través de Walls ni Hatchways cerrados; se mide por el camino más corto que los rodea (infinito si no hay camino)
function obstacles(sc) { const o = []; for (const w of sc.walls || []) o.push([[w.x1, w.y1], [w.x2, w.y2]]); for (const h of hs(sc)) if (!h.open) o.push([A(h), B(h)]); return o; }
function pathLen(p, q, sc) {
  const obs = obstacles(sc), o3 = (p1, q1, r1) => (q1[0] - p1[0]) * (r1[1] - p1[1]) - (q1[1] - p1[1]) * (r1[0] - p1[0]), onS = (p1, q1, r1) => Math.min(p1[0], q1[0]) - 1e-9 <= r1[0] && r1[0] <= Math.max(p1[0], q1[0]) + 1e-9 && Math.min(p1[1], q1[1]) - 1e-9 <= r1[1] && r1[1] <= Math.max(p1[1], q1[1]) + 1e-9,
    incl = (a, b, c, d) => { const d1 = o3(a, b, c), d2 = o3(a, b, d), d3 = o3(c, d, a), d4 = o3(c, d, b); if (((d1 > 1e-12 && d2 < -1e-12) || (d1 < -1e-12 && d2 > 1e-12)) && ((d3 > 1e-12 && d4 < -1e-12) || (d3 < -1e-12 && d4 > 1e-12))) return true; return (Math.abs(d1) <= 1e-12 && onS(a, b, c)) || (Math.abs(d2) <= 1e-12 && onS(a, b, d)) || (Math.abs(d3) <= 1e-12 && onS(c, d, a)) || (Math.abs(d4) <= 1e-12 && onS(c, d, b)); },
    cross = (a, b) => obs.some(([c, d]) => incl(a, b, c, d));
  if (!cross(p, q)) return Math.hypot(p[0] - q[0], p[1] - q[1]);
  const nodes = [p, q], E = 0.02;
  for (const [c, d] of obs) { const l = Math.hypot(d[0] - c[0], d[1] - c[1]) || 1, ux = (d[0] - c[0]) / l, uy = (d[1] - c[1]) / l;
    for (const [pt, s] of [[c, -1], [d, 1]]) for (const k of [0, 1]) nodes.push([pt[0] + ux * E * s - uy * E * (k ? 1 : -1), pt[1] + uy * E * s + ux * E * (k ? 1 : -1)]); }
  const n = nodes.length, dist = new Array(n).fill(Infinity), done = new Array(n).fill(false); dist[0] = 0;
  for (let it = 0; it < n; it++) { let i = -1; for (let k = 0; k < n; k++) if (!done[k] && (i < 0 || dist[k] < dist[i])) i = k; if (i < 0 || dist[i] === Infinity) break; if (i === 1) break; done[i] = true;
    for (let k = 0; k < n; k++) if (!done[k]) { const w = Math.hypot(nodes[i][0] - nodes[k][0], nodes[i][1] - nodes[k][1]); if (dist[i] + w < dist[k] && !cross(nodes[i], nodes[k])) dist[k] = dist[i] + w; } }
  return dist[1];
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
  P.boardingStart = function () { this.formBoardingSquads(); for (const u of this.units) for (const m of u.models) { if (m.prof && m.prof.M > 9) m.prof = { ...m.prof, M: 9 }; if (m.mods) delete m.mods.scouts; } };
  // Form Boarding Squads: cada unidad con Starting Strength 10 se divide en dos de 5 (coste en puntos: mitad, redondeado hacia arriba)
  P.formBoardingSquads = function () {
    for (const u of this.units.slice()) { if (U.alive(u).length !== 10 || (u.startingStrength || 10) !== 10 || u.flags.splitOnce) continue;
      const pts = u.points != null ? u.points : (u.pts != null ? u.pts : null), nu = this.splitUnit(u);
      if (pts != null && nu) { const h = Math.ceil(pts / 2); for (const x of [u, nu]) { if (u.points != null) x.points = h; else x.pts = h; } } }
  };
  // Entry Zones: scenario.entryZones = [{id, owner, x,y,w,h | poly}]
  P.entryZones = function (p) { return ((this.scenario && this.scenario.entryZones) || []).filter(z => p == null || z.owner === p); };
  P.boardingZoneOccupied = function (z) { return zoneUnits(this, z).length > 0; };
  P.boardingSetUpError = function (u, o = {}) {
    if (!ba(this)) return null; const zs = this.entryZones(u.owner); if (!zs.length) return null;
    const alive = U.alive(u), inf = u.flags && u.flags.infiltrators;
    const z = zs.find(z => alive.every(m => zoneOf(m, z) || (o.deploy && inf && ezDist(m, z) <= 6 + 1e-9)));
    if (!z) return 'Boarding Actions: la unidad debe quedar íntegramente dentro de una de tus Entry Zones';
    const other = zoneUnits(this, z, u).filter(x => !o.deploy || true);
    if (o.deploy) { const isC = U.alive(u).some(m => U.modelKw(m).includes('CHARACTER')); const n = (this.entryZones(u.owner).find(zz => zz === z), (z._deployed ||= []).filter(x => x !== u && U.alive(x).length)); if (n.some(x => U.alive(x).some(m => U.modelKw(m).includes('CHARACTER')) === isC)) return 'Boarding Actions: máximo una unidad no-CHARACTER y una CHARACTER por Entry Zone al desplegar'; u._ezPending = z; }
    else if (other.length) return 'Boarding Actions: no se puede colocar una unidad en una Entry Zone en la que ya hay otra unidad';
    return null;
  };
  const ezDist = (m, z) => { if (z.poly) return zoneOf(m, z) ? 0 : 0.0 + minEdge(m, z.poly); const dx = Math.max(z.x - m.x, 0, m.x - (z.x + z.w)), dy = Math.max(z.y - m.y, 0, m.y - (z.y + z.h)); return Math.max(0, Math.hypot(dx, dy) - m.r); };
  const minEdge = (m, poly) => { let b = Infinity; for (let i = 0; i < poly.length; i++) { const a = poly[i], c = poly[(i + 1) % poly.length]; b = Math.min(b, ptSeg([m.x, m.y], a, c)); } return Math.max(0, b - m.r); };
  P.ezCommit = function (u) { if (u._ezPending) { (u._ezPending._deployed ||= []).push(u); delete u._ezPending; } };
  // Tactical Manoeuvres (inicio de la fase de Disparo)
  P.tacticalManoeuvres = async function (p) {
    if (!ba(this)) return; const cand = this.bf(p).filter(u => { const f = this.tf(u); return !u.flags.battleShocked && !this.engaged(u) && !f.advanced && !f.fellBack && !f.setUp && !f.arrivedNow; });
    const used = new Set();
    for (;;) {
      const units = cand.filter(u => !used.has(u)); if (!units.length) return;
      const u = await this.ask('tacticalUnit', p, { units, optional: true }, () => null); if (!u || !units.includes(u)) return; used.add(u);
      const opts = ['Set to Defend', 'Set Overwatch'];
      const bl = U.unitKeywords(u).has('BATTLELINE'), objs = this.objectivesInRange(u).filter(o => o.controller === p && o.secured !== p);
      if (bl && objs.length) opts.unshift('Secure Site');
      const mode = await this.ask('tacticalManoeuvre', p, { unit: u, options: opts }, () => opts[0]); if (!mode || !opts.includes(mode)) continue;
      const f = this.tf(u); f.noShoot = true; f.noCharge = true; f.tacticalManoeuvre = mode;
      if (mode === 'Set to Defend') u.flags.setToDefend = true;
      if (mode === 'Set Overwatch') u.flags.boardingOverwatch = this.turn;
      if (mode === 'Secure Site') { const o = objs.length > 1 ? await this.ask('selectObjective', p, { options: objs }, () => objs[0]) : objs[0]; (u.flags.secureSite = o); }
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
    for (const w of this.bf(opp)) { if (!w.flags.boardingOverwatch || U.alive(w).length === 0 || this.engaged(w)) continue; if (this.turn !== w.flags.boardingOverwatch + 1) continue;
      const used = (w.flags._owUsed ||= new Set()); if (used.has(this.turn)) continue;
      if (!(await this.ask('useOverwatchBA', opp, { unit: w, target }, () => true))) continue; used.add(this.turn);
      if (this.snapShoot) await this.snapShoot(w, opp, { onlyTarget: target, boarding: true }); }
  };
  P.boardingClearOverwatch = function (p) { for (const u of this.units) if (u.owner === p) delete u.flags.boardingOverwatch; };
  P.objectivesInRange = function (u) { const sc = this.scenario; return (sc.objectives || []).filter(o => U.alive(u).some(m => T.inRange(m, o, sc))); };
  P.boardingTurnCheck = function () { const sc = this.scenario; for (const o of sc.objectives || []) o._turnEval = true; this.updateObjectives(); for (const o of sc.objectives || []) delete o._turnEval; };
  P.boardingInstall = function () {
    if (!ba(this) || this._baInstalled) return; this._baInstalled = true;
    this.boardingStart();
    this.on('startOfTurn', async () => this.boardingTurnCheck()); this.on('endOfTurn', async () => this.boardingTurnCheck());
    this.on('startOfCommand', async (g, p) => { await this.boardingStartOfCommand(p);  });
    this.on('startOfPhase', async (g, ph, p) => { if (ph === 'shooting') await this.tacticalManoeuvres(p); });
    this.on('unitMoved', async (g, u, type) => { if (u.owner === this.active) await this.boardingOverwatch(u, u.owner); });
    this.on('chargeTargetsSelected', async (g, u, ts, p) => { await this.boardingOverwatch(u, p); });
    this.on('unitSetUp', async (g, u, p) => { await this.ezCommit(u); if (this.phase !== 'deploy') await this.boardingOverwatch(u, p); });
    this.on('hatchwayOpened', async (g, u, h, p) => { await this.boardingOverwatch(u, p); });
  };
  P.hatchways = function () { return hs(this.scenario); };
  // Reglas de Pile-in / Consolidation en Boarding Actions
  P.boardingGuard = function (u, spec, kind) {
    const sc = this.scenario; if (!sc || !sc.boarding) return;
    const enemies = this.enemies(u.owner).filter(e => e.location === 'battlefield' && U.alive(e).length);
    const env = this.env(); const visibleTo = e => U.alive(u).some(m => U.alive(e).some(o => T.visible(m, o, env)));
    const vis = new Set(enemies.filter(visibleTo)); let sweep = null;
    if (kind === 'consolidate' && u.flags.sweepAmbush) { const cl = enemies.slice().sort((a, b) => this.unitDist(u, a) - this.unitDist(u, b))[0]; if (cl && !vis.has(cl)) sweep = cl; }   // Sweeping Ambush
    const prev = spec.after;
    spec.after = () => { const e = prev ? prev() : null; if (e) return e; const bad = this.engagedWith(u).find(x => !vis.has(x) && x !== sweep); return bad ? `Boarding Actions: no puede terminar el movimiento en Engagement Range de ${bad.name}, que no era visible para la unidad al empezar` : null; };
  };
  // Operate Hatchway: al final de Move Units, cada unidad no enganchada puede intentar operar un Hatchway a 1"
  P.operateHatchways = async function (p) {
    const sc = this.scenario; if (!sc || !sc.boarding || !hs(sc).length) return;
    const used = new Set();
    for (;;) {
      const opts = []; for (const u of this.mine(p)) { if (used.has(u) || u.location !== 'battlefield' || !U.alive(u).length || this.engaged(u)) continue; for (const h of hs(sc)) if (U.alive(u).some(m => dist(m, h) <= 1 + 1e-9)) opts.push({ unit: u, hatch: h, id: u.id + ':' + (h.id || ''), name: `${u.name} → ${h.open ? 'cerrar' : 'abrir'} Hatchway ${h.id || ''}` }); }
      if (!opts.length) return;
      const c = await this.ask('operateHatchway', p, { options: opts }, () => null); if (!c || !opts.includes(c)) return;
      used.add(c.unit); await this.operateHatchway(c.unit, p, c.hatch);
    }
  };
  P.operateHatchway = async function (u, p, h, opts = {}) {
    const sc = this.scenario, opp = 1 - p;
    const blockers = opts.explicit ? [] : this.units.filter(e => e.owner === opp && e.location === 'battlefield' && U.alive(e).length && U.alive(e).some(m => dist(m, h) <= 1 + 1e-9) && U.alive(e).some(m => U.alive(u).some(o => opposite(m, o, h))));
    let prevented = false;
    if (blockers.length) { const c = await this.ask('preventHatchway', opp, { hatch: h, units: blockers }, () => blockers[0]);
      if (c && blockers.includes(c)) { let a, b; do { a = this.dice.d6() + toughness(u); b = this.dice.d6() + toughness(c); } while (a === b);
        await this.notify(`Hatchway ${h.id || ''}: tirada enfrentada ${u.name} ${a} contra ${c.name} ${b}.`, p); prevented = b > a; } }
    if (prevented) { await this.notify(`Hatchway ${h.id || ''}: ${u.name} no consigue operarlo.`, p); return false; }
    return h.open ? this.closeHatch(h, p) : this.openHatch(h, p, u);
  };
  P.closeHatch = async function (h, p) {
    for (const x of this.units) if (x.location === 'battlefield' && U.alive(x).some(m => U.alive(x).some(o => opposite(m, o, h)))) { await this.notify(`Hatchway ${h.id || ''}: no puede cerrarse, hay modelos de la misma unidad a ambos lados.`, p); return false; }
    h.open = false; await this.notify(`Hatchway ${h.id || ''}: cerrado.`, p); return true;
  };
  P.openHatch = async function (h, p, u) {
    h.open = true; await this.notify(`Hatchway ${h.id || ''}: abierto.`, p);
    if (u) { this.tf(u).hatchOpenedNoCharge = true;   // las unidades que quedan en Engagement Range serán elegibles para luchar, pero ninguna cuenta como que ha cargado
      await this.trigger('hatchwayOpened', u, h, p); await this.offerStratagemWindow('hatchway.opened', p, { unit: u, hatchway: h, active: p }); }
    return true;
  };
}
module.exports = { blocks, moveError, side, opposite, unitsWhollyOpposite, dist, engagedThrough, hatchVisibleTo, install, segInter };
