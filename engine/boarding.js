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

function install(P, T) {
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
