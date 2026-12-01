import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
// Terreno 3D de alta calidad: texturas PBR procedurales (suelo, escombro, piedra) + texturas reales del mod (madera, metal),
// ruinas huecas con ventanas/puertas y coronación quebrada, barricadas biseladas y escombros instanciados. Solo visual.

const hash = (x, y, s) => { let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1442695041)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function vnoise(x, y, per, s) { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = a => ((a % per) + per) % per;
  const a = hash(w(xi), w(yi), s), b = hash(w(xi + 1), w(yi), s), c = hash(w(xi), w(yi + 1), s), d = hash(w(xi + 1), w(yi + 1), s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
function fbm(N, base, oct, seed, gain = .5) { const H = new Float32Array(N * N); let amp = 1, tot = 0;
  for (let o = 0; o < oct; o++) { const per = base << o, k = per / N; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) H[j * N + i] += amp * vnoise(i * k, j * k, per, seed + o * 17); tot += amp; amp *= gain; }
  for (let i = 0; i < H.length; i++) H[i] /= tot; return H; }
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

function canvasTex(N, srgb) { const c = document.createElement('canvas'); c.width = c.height = N; const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; return t; }
// rellena albedo + normal a partir de una función (i,j,k)->[r,g,b,h]
function fill(map, nmap, N, fn, strength) {
  const ca = map.image, cn = nmap.image, xa = ca.getContext('2d'), xn = cn.getContext('2d'), ia = xa.createImageData(N, N), inn = xn.createImageData(N, N), H = new Float32Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = j * N + i, r = fn(i, j, k); ia.data[k * 4] = r[0]; ia.data[k * 4 + 1] = r[1]; ia.data[k * 4 + 2] = r[2]; ia.data[k * 4 + 3] = 255; H[k] = r[3]; }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = j * N + i, l = H[j * N + ((i + N - 1) % N)], r = H[j * N + ((i + 1) % N)], u = H[((j + N - 1) % N) * N + i], d = H[((j + 1) % N) * N + i];
    let nx = (l - r) * strength, ny = (u - d) * strength, nz = 1, m = Math.hypot(nx, ny, nz); inn.data[k * 4] = (nx / m * .5 + .5) * 255; inn.data[k * 4 + 1] = (ny / m * .5 + .5) * 255; inn.data[k * 4 + 2] = (nz / m * .5 + .5) * 255; inn.data[k * 4 + 3] = 255; }
  xa.putImageData(ia, 0, 0); xn.putImageData(inn, 0, 0); map.needsUpdate = true; nmap.needsUpdate = true;
}
const mix = (a, b, t) => a + (b - a) * t;

export function makeTextures(R, base) {
  const aniso = R.capabilities.getMaxAnisotropy(), T = {};
  const proc = (name, N, build, strength) => { const map = canvasTex(N, true), nmap = canvasTex(N, false); map.anisotropy = nmap.anisotropy = aniso; const cx = map.image.getContext('2d'); cx.fillStyle = '#4a4638'; cx.fillRect(0, 0, N, N); const cn = nmap.image.getContext('2d'); cn.fillStyle = '#8080ff'; cn.fillRect(0, 0, N, N); map.needsUpdate = nmap.needsUpdate = true;
    T[name] = { map, normal: nmap }; setTimeout(() => fill(map, nmap, N, build(N), strength), 0); };
  // suelo del tablero: tierra/ceniza con grietas, guijarros y manchas de vegetación seca
  proc('ground', 2048, N => { const lo = fbm(N, 3, 5, 11), md = fbm(N, 8, 4, 23), hi = fbm(N, 64, 3, 37), cr = fbm(N, 6, 4, 51), pb = fbm(N, 128, 2, 61), gr = fbm(N, 4, 4, 77);
    return (i, j, k) => { const t = lo[k], g = sstep(.52, .68, gr[k]), crack = Math.abs(cr[k] - .5) * 2, ck = 1 - sstep(.0, .022, crack), peb = sstep(.66, .74, pb[k]);
      let r = mix(mix(48, 86, t), 54, g * .6), gg = mix(mix(43, 78, t), 66, g * .6), b = mix(mix(32, 58, t), 38, g * .6); const sh = .72 + .5 * md[k] + .25 * (hi[k] - .5);
      r *= sh; gg *= sh; b *= sh; const c = 1 - ck * .38, p = 1 + peb * .38; return [Math.min(255, r * c * p), Math.min(255, gg * c * p), Math.min(255, b * c * p), (md[k] * .5 + hi[k] * .25 + peb * .5 - ck * .8) * 6]; }; }, 5);
  // escombro / grava
  proc('rubble', 1024, N => { const a = fbm(N, 16, 5, 91), b = fbm(N, 6, 3, 97), c = fbm(N, 96, 2, 103);
    return (i, j, k) => { const h = a[k], v = .55 + .9 * h, spk = sstep(.7, .85, c[k]); return [Math.min(255, (84 + 20 * b[k]) * v + spk * 40), Math.min(255, (78 + 18 * b[k]) * v + spk * 38), Math.min(255, (70 + 14 * b[k]) * v + spk * 34), (h + spk * .2) * 8]; }; }, 4);
  // sillería de ruinas: bloques con juntas, erosión, manchas verticales
  proc('stone', 1024, N => { const er = fbm(N, 12, 5, 131), st = new Float32Array(N * N), n2 = fbm(N, 4, 4, 137); const ROW = N / 8, COL = N / 4;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) st[j * N + i] = vnoise(i / N * 24, j / N * 3, 24, 149);
    return (i, j, k) => { const row = Math.floor(j / ROW), off = (row & 1) ? COL / 2 : 0, x = (i + off) % N, col = Math.floor(x / COL), xl = x % COL, yl = j % ROW, d = Math.min(xl, COL - xl, yl, ROW - yl), mort = d < 5, e = sstep(5, 16, d), tint = .82 + .3 * hash(row, col, 5), grime = .78 + .35 * st[k] + .2 * (n2[k] - .5);
      let v = tint * grime * (.85 + .3 * er[k]); if (mort) v *= .45; const chip = sstep(.68, .8, er[k]) * .25; v *= 1 - chip;
      return [Math.min(255, 122 * v), Math.min(255, 113 * v), Math.min(255, 98 * v), mort ? 0 : (e * .7 + er[k] * .5 - chip) * 9]; }; }, 5);

  // texturas reales del mod (mesa y metal)
  const ld = new THREE.TextureLoader(), real = (file, srgb) => { const t = ld.load(base + 'tex/' + file); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = aniso; return t; };
  T.wood = { map: real('wood.webp', true), normal: real('wood_n.webp', false) }; T.metal = { map: real('metal.webp', true), normal: real('metal_n.webp', false) };
  return T;
}
const rep = (t, x, y) => { t.map.repeat.set(x, y); t.normal.repeat.set(x, y); };
const std = (t, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ map: t.map, normalMap: t.normal, normalScale: new THREE.Vector2(1, 1), roughness: .9, metalness: 0 }, o));

// ---- geometría ----
function rdp(p, tol) { if (p.length < 3) return p; const a = p[0], b = p[p.length - 1], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1e-9; let mi = 0, md = 0;
  for (let i = 1; i < p.length - 1; i++) { const d = Math.abs((p[i][0] - a[0]) * dy - (p[i][1] - a[1]) * dx) / L; if (d > md) { md = d; mi = i; } }
  if (md > tol) { const l = rdp(p.slice(0, mi + 1), tol), r = rdp(p.slice(mi), tol); return l.slice(0, -1).concat(r); } return [a, b]; }
function simplify(poly, tol) { let p = poly.slice(); if (p.length > 1 && p[0][0] === p[p.length - 1][0] && p[0][1] === p[p.length - 1][1]) p.pop();
  // corta el anillo por los dos puntos más lejanos para que RDP no pierda esquinas
  let ia = 0, ib = 0, best = -1; for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) { const d = (p[i][0] - p[j][0]) ** 2 + (p[i][1] - p[j][1]) ** 2; if (d > best) { best = d; ia = i; ib = j; } }
  const A = p.slice(ia, ib + 1), B = p.slice(ib).concat(p.slice(0, ia + 1)), s = rdp(A, tol).slice(0, -1).concat(rdp(B, tol).slice(0, -1)); return s.length >= 3 ? s : p; }
const area = p => p.reduce((s, q, i) => s + q[0] * p[(i + 1) % p.length][1] - p[(i + 1) % p.length][0] * q[1], 0) / 2;
const shape = p => new THREE.Shape(p.map(([x, y]) => new THREE.Vector2(x, y)));
const flatGeo = (g, lift) => { g.rotateX(Math.PI / 2); g.translate(0, lift, 0); return g; };

function wallGeo(L, Hmax, seed, t) {
  const n = Math.max(2, Math.round(L / .4)), prof = [];
  for (let k = 0; k <= n; k++) { const u = -t / 2 + (L + t) * k / n; let hh = Hmax * (.5 + .5 * (.65 * vnoise(k * .45, seed % 97, 1024, seed) + .35 * hash(k, seed, 7))); if (k === 0 || k === n) hh *= .88; prof.push([u, hh]); }
  const minH = Math.min(...prof.map(q => q[1])), sh = new THREE.Shape(), door = L > 3 && hash(seed, 1, 3) > .3; let d0 = 0, d1 = 0;
  sh.moveTo(-t / 2, 0);
  if (door) { d0 = L * .5 - .5 + (hash(seed, 2, 3) - .5) * L * .25; d1 = d0 + 1.05; const dh = Math.min(2.4, minH * .66); sh.lineTo(d0, 0); sh.lineTo(d0, dh); sh.lineTo(d0 + .12, dh + .12); sh.lineTo(d1 - .12, dh + .12); sh.lineTo(d1, dh); sh.lineTo(d1, 0); }
  sh.lineTo(L + t / 2, 0); for (let k = n; k >= 0; k--) sh.lineTo(prof[k][0], prof[k][1]);
  if (minH > 2.3) { const wy = minH * .42, wh = Math.min(1.05, minH * .36);
    for (let u = .85; u < L - .45; u += 1.55) { if (door && u + .45 > d0 - .15 && u - .45 < d1 + .15) continue; const p = new THREE.Path(); p.moveTo(u - .3, wy); p.lineTo(u - .3, wy + wh - .15); p.lineTo(u, wy + wh); p.lineTo(u + .3, wy + wh - .15); p.lineTo(u + .3, wy); sh.holes.push(p); } }
  return new THREE.ExtrudeGeometry(sh, { depth: t, bevelEnabled: false, curveSegments: 1 });
}

export function buildTerrain(L, T, opts = {}) {
  rep(T.ground, 4, 2.9333); rep(T.stone, .42, .42); rep(T.rubble, .45, .45); rep(T.metal, .16, .16);
  const mats = { stone: std(T.stone, { roughness: .95 }), rubble: std(T.rubble, { roughness: 1 }), metal: std(T.metal, { roughness: .6, metalness: .35, color: 0xb4bcc6, normalScale: new THREE.Vector2(.3, .3) }) };
  const walls = [], floors = [], crates = [], patches = [], rocks = [], tmp = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), pos = new THREE.Vector3(); let seed = 1;
  for (const a of L.areas || []) {
    (a.polys || [a.poly]).forEach(p => { const g = new THREE.ShapeGeometry(shape(p)); patches.push(flatGeo(g, .012)); });
    if (opts.skip) continue;
    for (const f of a.features || []) { seed++; const h = f.height != null ? f.height : (f.category === 'dense' ? 5 : 2);
      if (f.category === 'dense') {
        let p = simplify(f.poly, .2); if (area(p) < 0) p.reverse(); const t = .3;
        floors.push(flatGeo(new THREE.ExtrudeGeometry(shape(p), { depth: .14, bevelEnabled: false }), .14));
        for (let i = 0; i < p.length; i++) { const p0 = p[i], p1 = p[(i + 1) % p.length], dx = p1[0] - p0[0], dy = p1[1] - p0[1], Ln = Math.hypot(dx, dy); if (Ln < .45) continue; const ux = dx / Ln, uy = dy / Ln;
          const g = wallGeo(Ln, h, seed * 31 + i, t); g.applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3(ux, 0, uy), new THREE.Vector3(0, 1, 0), new THREE.Vector3(-uy, 0, ux)).setPosition(p0[0], .14, p0[1])); walls.push(g);
          const cnt = 2 + (hash(seed, i, 9) > .5 ? 1 : 0); for (let k = 0; k < cnt; k++) { const r = hash(seed * 7 + i, k, 11), off = .12 + hash(seed * 13 + i, k, 15) * .7, sc = .09 + hash(seed, i * 5 + k, 19) * .2;
            pos.set(p0[0] + dx * r + uy * off, .03 + sc * .3, p0[1] + dy * r - ux * off); e.set(hash(i, k, 1) * 6, hash(i, k, 2) * 6, hash(i, k, 3) * 6); q.setFromEuler(e); s.set(sc * (.8 + hash(i, k, 4)), sc * .65, sc * (.8 + hash(i, k, 5))); rocks.push(new THREE.Matrix4().compose(pos, q, s)); } }
      } else {
        let p = simplify(f.poly, .14); if (area(p) < 0) p.reverse(); const bt = .05, dp = h * .7; const g = new THREE.ExtrudeGeometry(shape(p), { depth: dp, bevelEnabled: true, bevelThickness: bt, bevelSize: .05, bevelSegments: 2, curveSegments: 1 }); crates.push(flatGeo(g, dp + bt));
      }
    }
  }
  const out = new THREE.Group();
  const add = (geos, mat) => { if (!geos.length) return; const m = new THREE.Mesh(mergeGeometries(geos, false), mat); m.castShadow = true; m.receiveShadow = true; out.add(m); };
  if (patches.length) { const pm = new THREE.Mesh(mergeGeometries(patches, false), std(T.rubble, { roughness: 1, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })); pm.receiveShadow = true; out.add(pm); }
  add(walls, mats.stone); add(floors, mats.rubble); add(crates, mats.metal);
  if (rocks.length) { const ico = new THREE.IcosahedronGeometry(1, 2), pa = ico.attributes.position; for (let i = 0; i < pa.count; i++) { const k = .78 + .4 * hash(Math.round(pa.getX(i) * 40), Math.round(pa.getY(i) * 40) + Math.round(pa.getZ(i) * 40), 3); pa.setXYZ(i, pa.getX(i) * k, pa.getY(i) * k, pa.getZ(i) * k); } ico.computeVertexNormals();
    const im = new THREE.InstancedMesh(ico, mats.rubble, rocks.length); rocks.forEach((m, i) => im.setMatrixAt(i, m)); im.castShadow = im.receiveShadow = true; out.add(im); }
  return out;
}

// mesa de madera (textura real del mod) bajo el tablero y suelo de sala
export function buildTable(T) {
  const g = new THREE.Group(), box = new THREE.BoxGeometry(72, 3, 56); const uv = box.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 4, uv.getY(i) * 3);
  const tbl = new THREE.Mesh(box, std(T.wood, { roughness: .6, metalness: .05 })); tbl.position.set(30, -1.52, 22); tbl.receiveShadow = true; tbl.castShadow = true; g.add(tbl);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(500, 500), new THREE.MeshStandardMaterial({ color: 0x0d0f12, roughness: 1 })); floor.rotation.x = -Math.PI / 2; floor.position.set(30, -26, 22); floor.receiveShadow = true; g.add(floor);
  return g;
}
export function groundMaterial(T) { rep(T.ground, 4, 2.9333); return std(T.ground, { roughness: .96, normalScale: new THREE.Vector2(1.2, 1.2) }); }
