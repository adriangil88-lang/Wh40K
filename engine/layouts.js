'use strict';
// Layouts del Warhammer Event Companion v1.2 (pp.9-53). Coordenadas en pulgadas: x 0..44 (izq→der), y 0..60 (arriba→abajo) como en las páginas (rojo = zona del Atacante arriba/izquierda).
// Cada zona es una lista de polígonos (unión). Fuente: cotas impresas en cada página (missions/layouts/pNN_X.png). Solo están codificados los layouts marcados 'verified'.
const R = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
// Las 6 formas de despliegue (cotas impresas). 'cut' = discos excluidos de la zona (radio en pulgadas).
const SHAPES = {
  step:   { line: [[0,34],[44,26]], attacker: [R(0,0,22,20), R(22,0,44,12)], defender: [R(22,40,44,60), R(0,48,22,60)] },                 // p9: 22x20 + 22x12
  vband:  { line: [[22,0],[22,60]], attacker: [R(0,0,12,60)], defender: [R(32,0,44,60)] },                                               // p10: bandas de 12"
  hband:  { line: [[0,30],[44,30]], attacker: [R(0,0,44,18)], defender: [R(0,42,44,60)] },                                               // p14: bandas de 18"
  stepv:  { line: [[25,0],[19,60]], attacker: [R(0,0,14,30), R(0,30,8,60)], defender: [R(36,0,44,30), R(30,30,44,60)] },               // p12: 14"/8" y 8"/14"
  circle: { line: [[0,60],[44,0]], attacker: [R(0,0,22,30)], defender: [R(22,30,44,60)], cut: [{ c: [22, 30], r: 9 }] },               // p11: cuadrantes menos radio 9" del centro
  diag:   { line: [[0,45],[44,15]], attacker: [[[0,0],[44,0],[0,30]]], defender: [[[44,60],[0,60],[44,30]]] },                           // p16: triángulos 44x30
};
const PAGES = {
  step: ['09_A','18_A','25_B','28_B','37_B','39_A','43_B','47_C','49_B','53_C'],
  vband: ['10_B','19_B','23_C','31_B','33_A','40_B'],
  hband: ['14_C','17_C','22_B','30_A','35_C'],
  stepv: ['12_A','15_A','26_C','29_C','38_C','42_A','45_A','50_C','51_A'],
  circle: ['11_C','13_B','20_C','24_A','27_A','34_B','41_C','44_C'],
  diag: ['16_B','21_A','32_C','36_A','46_B','48_A','52_B'],
};
// 'line' = línea de puntos que divide el tablero en dos mitades (territorios), pasa por el centro (22,30); medida por ajuste a los puntos de cada página (ángulos 10.2°, 90°, 0°, 5.7°, 126.3°, 145.7° coinciden con 4"/22", 3"/30", y los bordes de zona).
const LAYOUTS = {};
for (const [shape, ids] of Object.entries(PAGES)) for (const id of ids) LAYOUTS['p' + id] = Object.assign({ shape, status: 'zones-only' }, SHAPES[shape]);

// Objetivos extraídos de los vectores (iconos) del Event Companion v1.3 (14-oct-2026), calibrados al campo 44x60 (±0.05"). 249 objetivos.
const OBJECTIVES = {"p09_A":{"home0":[16.45,10.08],"home1":[25.79,47.37],"markers":[["C",22.02,30.0],["D",36.82,18.06],["D",7.29,40.89]]},"p10_B":{"home0":[6.65,28.8],"home1":[37.35,31.35],"markers":[["C",24.22,30.04],["D",24.94,9.5],["D",19.18,50.73]]},"p11_C":{"home0":[10.0,9.49],"home1":[33.82,51.22],"markers":[["C",21.99,30.0],["D",35.05,10.68],["D",10.12,49.39]]},"p12_A":{"home0":[8.27,10.78],"home1":[35.87,49.42],"markers":[["C",18.03,32.53],["C",25.61,27.35],["D",30.42,10.72],["D",13.29,49.66]]},"p13_B":{"home0":[8.22,9.52],"home1":[35.97,50.46],"markers":[["C",24.88,26.97],["C",19.5,33.18],["D",9.49,50.01],["D",34.67,9.81]]},"p14_C":{"home0":[10.66,10.0],"home1":[32.94,49.64],"markers":[["C",23.08,34.23],["C",20.98,25.81],["D",7.2,37.88],["D",36.66,22.06]]},"p15_A":{"home0":[6.88,9.57],"home1":[37.09,50.52],"markers":[["C",21.38,28.21],["D",30.48,11.05],["D",13.49,49.13]]},"p16_B":{"home0":[8.46,8.59],"home1":[35.42,51.23],"markers":[["C",23.79,28.9],["D",33.44,13.63],["D",10.63,46.58]]},"p17_C":{"home0":[21.85,12.64],"home1":[22.34,47.45],"markers":[["C",19.86,30.13],["D",7.36,37.82],["D",35.62,22.41]]},"p18_A":{"home0":[12.26,8.81],"home1":[31.52,51.58],"markers":[["C",21.95,29.79],["D",34.82,15.75],["D",9.16,44.29]]},"p19_B":{"home0":[8.03,12.26],"home1":[36.46,47.71],"markers":[["C",21.15,28.61],["D",27.66,10.92],["D",16.53,49.44]]},"p20_C":{"home0":[8.31,10.71],"home1":[35.47,49.42],"markers":[["C",22.02,30.0],["D",33.49,13.12],["D",9.97,46.97]]},"p21_A":{"home0":[10.9,8.3],"home1":[32.96,51.97],"markers":[["C",20.27,24.35],["C",24.48,34.97],["D",8.35,46.06],["D",35.07,14.29]]},"p22_B":{"home0":[11.82,10.57],"home1":[31.36,49.57],"markers":[["C",24.19,34.69],["C",19.97,25.21],["D",37.62,25.5],["D",6.49,34.74]]},"p23_C":{"home0":[5.95,22.01],"home1":[37.8,37.89],"markers":[["C",22.48,34.76],["C",21.52,25.28],["D",18.2,48.93],["D",25.98,10.97]]},"p24_A":{"home0":[8.48,9.61],"home1":[36.18,51.09],"markers":[["C",26.54,22.51],["C",17.79,37.73],["D",12.29,51.77],["D",32.22,7.25]]},"p25_B":{"home0":[9.81,12.2],"home1":[33.72,48.04],"markers":[["C",33.33,29.46],["C",10.98,30.4],["D",37.34,16.98],["D",6.75,42.95]]},"p26_C":{"home0":[8.99,8.73],"home1":[34.9,51.09],"markers":[["C",20.34,36.37],["C",23.21,24.05],["D",29.33,8.61],["D",15.2,51.11]]},"p27_A":{"home0":[9.31,10.38],"home1":[34.48,49.42],"markers":[["C",20.57,36.76],["C",24.29,23.31],["D",9.86,46.88],["D",34.62,13.48]]},"p28_B":{"home0":[17.4,10.91],"home1":[26.71,48.79],"markers":[["C",21.97,26.25],["C",22.14,33.82],["D",35.08,17.01],["D",9.01,43.03]]},"p29_C":{"home0":[8.46,9.83],"home1":[35.43,50.19],"markers":[["C",26.11,27.31],["C",18.13,32.73],["D",18.95,49.96],["D",25.21,9.86]]},"p30_A":{"home0":[18.91,11.57],"home1":[24.92,48.62],"markers":[["C",20.25,36.36],["C",24.01,22.81],["D",7.98,35.17],["D",36.32,24.9]]},"p31_B":{"home0":[6.18,21.01],"home1":[37.8,38.89],"markers":[["C",22.32,23.1],["C",21.65,37.11],["D",18.2,48.93],["D",25.87,10.97]]},"p32_C":{"home0":[12.23,8.18],"home1":[31.75,52.08],"markers":[["C",20.5,34.18],["C",23.63,25.94],["D",9.24,45.95],["D",34.41,14.18]]},"p33_A":{"home0":[7.81,14.41],"home1":[36.94,45.09],"markers":[["C",26.6,27.7],["C",17.58,32.76],["D",27.17,10.01],["D",16.58,49.89]]},"p34_B":{"home0":[8.64,7.61],"home1":[36.17,52.31],"markers":[["C",19.14,33.77],["C",24.61,26.38],["D",34.35,17.35],["D",8.9,42.58]]},"p35_C":{"home0":[22.77,11.48],"home1":[20.52,48.2],"markers":[["C",18.18,30.2],["C",25.88,29.38],["D",34.62,21.41],["D",9.4,38.58]]},"p36_A":{"home0":[12.64,8.76],"home1":[32.61,50.87],"markers":[["C",21.1,27.12],["D",10.05,47.97],["D",34.08,12.34]]},"p37_B":{"home0":[11.95,8.48],"home1":[32.68,51.45],"markers":[["C",24.45,28.51],["D",35.39,17.49],["D",8.75,42.6]]},"p38_C":{"home0":[8.41,8.27],"home1":[36.09,51.63],"markers":[["C",20.69,28.09],["D",27.56,7.89],["D",16.6,51.14]]},"p39_A":{"home0":[17.28,10.58],"home1":[26.35,49.81],"markers":[["C",26.35,23.28],["C",17.7,36.86],["D",36.66,18.54],["D",7.21,41.17]]},"p40_B":{"home0":[7.45,9.66],"home1":[36.63,50.18],"markers":[["C",15.89,33.57],["C",27.98,26.79],["D",24.0,8.48],["D",20.03,51.54]]},"p41_C":{"home0":[6.34,14.53],"home1":[37.51,45.19],"markers":[["C",20.18,25.57],["C",23.82,34.51],["D",11.92,51.02],["D",31.96,9.0]]},"p42_A":{"home0":[7.61,7.67],"home1":[36.53,52.44],"markers":[["C",18.97,30.0],["D",30.59,11.37],["D",13.25,48.66]]},"p43_B":{"home0":[17.67,11.83],"home1":[26.66,47.45],"markers":[["C",22.06,27.24],["D",36.75,19.13],["D",7.52,41.01]]},"p44_C":{"home0":[8.32,10.0],"home1":[36.35,49.77],"markers":[["C",21.91,26.62],["D",11.17,47.89],["D",32.9,11.9]]},"p45_A":{"home0":[8.41,8.27],"home1":[36.09,51.63],"markers":[["C",17.64,31.07],["C",26.63,27.82],["D",27.56,7.89],["D",16.6,51.14]]},"p46_B":{"home0":[12.64,8.76],"home1":[32.61,50.87],"markers":[["C",23.47,26.04],["C",20.47,33.8],["D",10.05,47.97],["D",34.08,12.34]]},"p47_C":{"home0":[12.07,8.38],"home1":[32.78,51.45],"markers":[["C",21.02,33.99],["C",23.61,25.89],["D",35.48,17.42],["D",8.87,42.58]]},"p48_A":{"home0":[10.3,9.62],"home1":[34.31,50.63],"markers":[["C",21.04,28.95],["D",33.76,11.97],["D",10.34,48.08]]},"p49_B":{"home0":[11.31,9.89],"home1":[32.84,49.72],"markers":[["C",22.02,27.89],["D",31.65,15.35],["D",10.62,43.72]]},"p50_C":{"home0":[7.98,10.81],"home1":[35.56,50.1],"markers":[["C",21.38,28.21],["D",31.4,9.85],["D",12.5,50.13]]},"p51_A":{"home0":[7.16,8.67],"home1":[36.87,51.31],"markers":[["C",25.44,29.81],["D",29.81,10.18],["D",14.05,49.85]]},"p52_B":{"home0":[10.41,9.53],"home1":[33.93,50.48],"markers":[["C",22.03,32.18],["D",10.45,45.72],["D",33.43,14.32]]},"p53_C":{"home0":[8.83,11.15],"home1":[34.44,49.65],"markers":[["C",21.91,26.47],["D",7.4,40.86],["D",36.46,20.26]]}};
for (const [id, o] of Object.entries(OBJECTIVES)) { const key = Object.keys(LAYOUTS).find(k => k.startsWith(id)); if (key) LAYOUTS[key].objectives = o; }

// Lista de objetivos en formato de escenario (coordenadas del motor 60x44: x=y_página, y=x_página): role home0/home1/central/expansion (central = marcador a ≤3.5" del centro del tablero; el resto expansión).
function objectivesOf(id) {
  // Iconos del EC (Layouts Key p.8): Home / Central (círculo) / Expansion (rombo). El rol sale del icono, no de la distancia al centro.
  const o = (LAYOUTS[id] || {}).objectives; if (!o) return [];
  const out = [{ id: 'H0', x: o.home0[1], y: o.home0[0], role: 'home0' }, { id: 'H1', x: o.home1[1], y: o.home1[0], role: 'home1' }];
  let c = 0, e = 0;
  o.markers.forEach(([t, x, y]) => { const central = t === 'C'; out.push({ id: central ? 'C' + (++c) : 'E' + (++e), x: y, y: x, kind: central ? 'circle' : 'diamond', role: central ? 'central' : 'expansion' }); });
  return out;
}
// Territorio = mitad del campo que contiene la zona de despliegue del jugador; L.line separa las dos mitades (coordenadas de página 44x60).
function side(L, x, y) { const [[x0, y0], [x1, y1]] = L.line; return (x1 - x0) * (y - y0) - (y1 - y0) * (x - x0); }
function centroid(poly) { return [poly.reduce((a, p) => a + p[0], 0) / poly.length, poly.reduce((a, p) => a + p[1], 0) / poly.length]; }
function inTerritory(L, who, x, y) { const [cx, cy] = centroid((L[who] || [])[0]); return side(L, x, y) * side(L, cx, cy) > 0; }
function pip(x, y, poly) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; }
const inZone = (L, who, x, y) => (L[who] || []).some(p => pip(x, y, p)) && !(L.cut || []).some(d => Math.hypot(x - d.c[0], y - d.c[1]) < d.r);
// "Wholly within": toda la peana (círculo) dentro. Exacto para un polígono (centro dentro y distancia a cada arista ≥ radio, sin solapar los círculos recortados); si la peana abarca una unión de polígonos, se comprueban 128 puntos del borde.
const edgeDist = (x, y, poly) => { let d = Infinity; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[j], [xj, yj] = poly[i], dx = xj - xi, dy = yj - yi, l2 = dx * dx + dy * dy; let t = l2 ? ((x - xi) * dx + (y - yi) * dy) / l2 : 0; t = Math.max(0, Math.min(1, t)); d = Math.min(d, Math.hypot(x - (xi + t * dx), y - (yi + t * dy))); } return d; };
function modelWithin(L, who, m) {
  const polys = L[who] || [], cut = L.cut || [];
  if (cut.some(d => Math.hypot(m.x - d.c[0], m.y - d.c[1]) < d.r + m.r - 1e-9)) { if (cut.some(d => Math.hypot(m.x - d.c[0], m.y - d.c[1]) < d.r)) return false; }
  if (!cut.some(d => Math.hypot(m.x - d.c[0], m.y - d.c[1]) < d.r + m.r - 1e-9) && polys.some(pl => pip(m.x, m.y, pl) && edgeDist(m.x, m.y, pl) >= m.r - 1e-9)) return true;
  const pts = [[m.x, m.y]]; for (let a = 0; a < 128; a++) pts.push([m.x + m.r * Math.cos(a * Math.PI / 64), m.y + m.r * Math.sin(a * Math.PI / 64)]); return pts.every(([x, y]) => inZone(L, who, x, y));
}
function attach(game, id, attackerPlayer = 0) {
  const L = LAYOUTS[id]; if (!L) throw new Error('layout no codificado: ' + id);
  const who = p => p === attackerPlayer ? 'attacker' : 'defender';
  game.layout = { id, attackerPlayer };
  const TL = require('./terrain_layouts.json')[id];
  if (TL && game.scenario && !game.scenario.noAreas && !(game.scenario.areas || []).length) game.scenario.areas = JSON.parse(JSON.stringify(TL.areas)); // terreno exacto del EC v1.3 (áreas lógicas y características)
  const tr = m => ({ x: m.y, y: m.x, r: m.r }); // el motor usa tablero 60x44 (x largo); las páginas del EC son 44x60: se transpone
  game.inOwnZone = (m, p) => modelWithin(L, who(p), tr(m));
  game.inTerritory = (m, p) => inTerritory(L, who(p), m.y, m.x);
  const pts = m => { const a = [[m.y, m.x]]; for (let i = 0; i < 128; i++) a.push([m.y + m.r * Math.sin(i * Math.PI / 64), m.x + m.r * Math.cos(i * Math.PI / 64)]); return a; };
  const zone = p => (x, y) => inZone(L, who(p), x, y), terr = p => (x, y) => inTerritory(L, who(p), x, y);
  game.areaPred = (kind, p) => kind === 'zone' ? zone(p) : terr(p);
  // "within" = alguna parte de alguna peana dentro; "wholly within" = todas las peanas enteras dentro.
  game.unitWithin = (models, pred) => models.some(m => pts(m).some(([x, y]) => pred(x, y)));
  game.unitWhollyWithin = (models, pred) => models.length > 0 && models.every(m => pts(m).every(([x, y]) => pred(x, y)));
  game.edgeDist = (models, edge) => Math.min(...models.map(m => edge === 'left' ? m.x - m.r : edge === 'right' ? 60 - m.x - m.r : edge === 'top' ? m.y - m.r : 44 - m.y - m.r));
  game.inEnemyTerritory = (m, p) => inTerritory(L, who(1 - p), m.y, m.x);
  return L;
}
module.exports = { inTerritory, objectivesOf, LAYOUTS, SHAPES, inZone, modelWithin, attach, pip };
