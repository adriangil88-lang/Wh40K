'use strict';
// 01.04 Distancias: al punto más cercano de la peana. Peana redonda = cápsula de longitud 0; ovalada = cápsula (aprox. de la elipse).
// Modelo: {x,y,z,r (radio menor, pulgadas), len (distancia entre centros de los semicírculos, 0 si redonda), rot (rad), h (altura)}
const dot = (a, b) => a[0] * b[0] + a[1] * b[1];
function segPts(m) { const l = (m.len || 0) / 2, c = Math.cos(m.rot || 0), s = Math.sin(m.rot || 0); return [[m.x - l * c, m.y - l * s], [m.x + l * c, m.y + l * s]]; }
function pointSeg(p, a, b) {
  const ab = [b[0] - a[0], b[1] - a[1]], L = dot(ab, ab); let t = L ? dot([p[0] - a[0], p[1] - a[1]], ab) / L : 0; t = Math.max(0, Math.min(1, t));
  const q = [a[0] + ab[0] * t, a[1] + ab[1] * t]; return Math.hypot(p[0] - q[0], p[1] - q[1]);
}
function cross(o, a, b) { return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); }
function segInter(a, b, c, d) { const d1 = cross(a, b, c), d2 = cross(a, b, d), d3 = cross(c, d, a), d4 = cross(c, d, b); return ((d1 > 0) !== (d2 > 0)) && ((d3 > 0) !== (d4 > 0)); }
function segSeg(a, b, c, d) { if (segInter(a, b, c, d)) return 0; return Math.min(pointSeg(a, c, d), pointSeg(b, c, d), pointSeg(c, a, b), pointSeg(d, a, b)); }
// Distancia horizontal entre los bordes de las peanas (0 si se tocan o solapan)
const hooks = { measure: null, sc: null, ignoreWalls: false };   // Boarding Actions (Measurement): medir rodeando Walls y Hatchways cerrados
function rawHdist(m1, m2) { const [a, b] = segPts(m1), [c, d] = segPts(m2); return Math.max(0, segSeg(a, b, c, d) - m1.r - m2.r); }
function hdist(m1, m2) { const d = rawHdist(m1, m2); return hooks.sc && hooks.measure && !hooks.ignoreWalls ? hooks.measure(m1, m2, d) : d; }
// Distancia vertical: hueco entre los intervalos [z, z+h] de ambos modelos (0 si se solapan)
function vdist(m1, m2) { const a0 = m1.z || 0, a1 = a0 + (m1.h || 0), b0 = m2.z || 0, b1 = b0 + (m2.h || 0); return Math.max(0, Math.max(a0, b0) - Math.min(a1, b1)); }
const sdist = (m1, m2) => { const [a, b] = segPts(m1), [c, d] = segPts(m2); return segSeg(a, b, c, d) - m1.r - m2.r; };
const within = (m1, m2, H, V) => hdist(m1, m2) <= H + 1e-9 && vdist(m1, m2) <= V + 1e-9;
module.exports = { hooks, rawHdist, sdist, hdist, vdist, within, segPts, segSeg };
