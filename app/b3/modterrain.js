import * as THREE from 'three';
// Escenografía del mod (LCT 11e, TTS): mallas OBJ y texturas originales + tapetes de mesa. El encaje de cada pieza sobre la huella de las reglas
// se calculó offline (data/terrain_fit.json: pieza, giro y posición por huella). Solo visual.
let DATA = null, FIT = null, PLATES = null; const texs = new Map();
export const layoutKey = L => L.k;
export async function loadMod(base) { if (!DATA) { const [p, f, pl] = await Promise.all([fetch(base + 'data/terrain_pieces.json').then(r => r.json()), fetch(base + 'data/terrain_fit.json').then(r => r.json()), fetch(base + 'data/terrain_plates.json').then(r => r.json()).catch(() => null)]); DATA = p; FIT = f; PLATES = pl; } return FIT; }
function tex(base, file, R, srgb = true) { if (!texs.has(file)) texs.set(file, new Promise(res => new THREE.TextureLoader().load(base + 'tex/terrain/' + file, t => { t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = R.capabilities.getMaxAnisotropy(); t.wrapS = t.wrapT = THREE.RepeatWrapping; res(t); }, undefined, () => res(null)))); return texs.get(file); }
const geos = new Map();
function geo(name) { if (!geos.has(name)) { const d = DATA[name], g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(d.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(d.u, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(d.n, 3)); g.setIndex(d.i); geos.set(name, g); } return geos.get(name); }
export async function buildModPieces(L, base, R) {
  const fit = await loadMod(base), e = fit[layoutKey(L)]; if (!e) return null;
  const idx = [...new Set(e.f.map(f => f.t))], tx = {};
  await Promise.all(idx.map(async t => { tx[t] = await tex(base, (t >= 10 ? 'l' + (t - 10) : 'd' + t) + '.webp', R); }));
  const tm = await tex(base, 'm' + e.m + '.webp', R), mats = {};
  const mat = t => mats[t] || (mats[t] = new THREE.MeshStandardMaterial({ map: tx[t], color: tx[t] ? 0xffffff : 0x888888, roughness: .85, metalness: 0, side: THREE.DoubleSide }));
  const g = new THREE.Group();
  for (const f of e.f) { const m = new THREE.Mesh(geo(f.p), mat(f.t)); m.rotation.y = f.r * Math.PI / 180; m.scale.x = f.s; m.position.set(f.x, 0, f.z); m.castShadow = true; m.receiveShadow = true; g.add(m); }
  // Placas de base (huellas) del mod: mallas finas con patrón hexagonal, colocadas con la transformación completa de TTS (Euler Z, X, Y)
  if (PLATES && e.b && e.b.length) { const bt = await tex(base, 'b.webp', R), bm = new THREE.MeshStandardMaterial({ map: bt, roughness: .9, metalness: 0, side: THREE.DoubleSide }), pg = [];
    for (const [mi, x, y, z, rx, ry, rz, sx, sy, sz] of e.b) { const d = PLATES[mi]; if (!d) continue; if (!pg[mi]) { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(d.p, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(d.u, 2)); q.setAttribute('normal', new THREE.Float32BufferAttribute(d.n, 3)); q.setIndex(d.i); pg[mi] = q; }
      const m = new THREE.Mesh(pg[mi], bm); m.rotation.order = 'YXZ'; m.rotation.set(rx * Math.PI / 180, ry * Math.PI / 180, rz * Math.PI / 180); m.scale.set(sx, sy, sz); m.position.set(x, y - 1.0 + .002, z); m.receiveShadow = true; g.add(m); } }
  return { group: g, mat: tm };
}
