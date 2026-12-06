import * as THREE from 'three';
// Escenografía del mod (LCT 11e, TTS): mallas OBJ y texturas originales + tapetes de mesa. El encaje de cada pieza sobre la huella de las reglas
// se calculó offline (data/terrain_fit.json: pieza, giro y posición por huella). Solo visual.
let DATA = null, FIT = null; const texs = new Map();
export const layoutKey = L => L.k;
export async function loadMod(base) { if (!DATA) { const [p, f] = await Promise.all([fetch(base + 'data/terrain_pieces.json').then(r => r.json()), fetch(base + 'data/terrain_fit.json').then(r => r.json())]); DATA = p; FIT = f; } return FIT; }
function tex(base, file, R, srgb = true) { if (!texs.has(file)) texs.set(file, new Promise(res => new THREE.TextureLoader().load(base + 'tex/terrain/' + file, t => { t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = R.capabilities.getMaxAnisotropy(); t.wrapS = t.wrapT = THREE.RepeatWrapping; res(t); }, undefined, () => res(null)))); return texs.get(file); }
const geos = new Map();
function geo(name) { if (!geos.has(name)) { const d = DATA[name], g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(d.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(d.u, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(d.n, 3)); g.setIndex(d.i); geos.set(name, g); } return geos.get(name); }
export async function buildModPieces(L, base, R) {
  const fit = await loadMod(base), e = fit[layoutKey(L)]; if (!e) return null;
  const idx = [...new Set(e.f.map(f => f.t))], tx = {};
  await Promise.all(idx.map(async t => { tx[t] = await tex(base, (t >= 10 ? 'l' + (t - 10) : 'd' + t) + '.webp', R); }));
  const tm = await tex(base, 'm' + e.m + '.webp', R), mats = {};
  const mat = t => mats[t] || (mats[t] = new THREE.MeshStandardMaterial({ map: tx[t], color: tx[t] ? 0xffffff : 0x888888, roughness: t >= 10 ? .8 : .85, metalness: t >= 10 ? .2 : .12, side: THREE.DoubleSide }));
  const g = new THREE.Group();
  for (const f of e.f) { const m = new THREE.Mesh(geo(f.p), mat(f.t)); m.rotation.y = f.r * Math.PI / 180; m.scale.x = f.s; m.position.set(f.x, 0, f.z); m.castShadow = true; m.receiveShadow = true; g.add(m); }
  return { group: g, mat: tm };
}
