import * as THREE from 'three';
// Escenografía del mod (LCT 11e, TTS): mallas OBJ y texturas originales + tapetes de mesa. El encaje de cada pieza sobre la huella de las reglas
// se calculó offline (data/terrain_fit.json: pieza, giro y posición por huella). Solo visual.
let DATA = null, FIT = null; const texs = new Map();
export const layoutKey = L => { const a = L.areas || [], n = a.reduce((s, x) => s + x.features.length, 0), f = a[0] && a[0].features[0] ? a[0].features[0].poly[0] : [0, 0]; return a.length + '|' + n + '|' + f.join(','); };
export async function loadMod(base) { if (!DATA) { const [p, f] = await Promise.all([fetch(base + 'data/terrain_pieces.json').then(r => r.json()), fetch(base + 'data/terrain_fit.json').then(r => r.json())]); DATA = p; FIT = f; } return FIT; }
function tex(base, file, R, srgb = true) { if (!texs.has(file)) texs.set(file, new Promise(res => new THREE.TextureLoader().load(base + 'tex/terrain/' + file, t => { t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = R.capabilities.getMaxAnisotropy(); t.wrapS = t.wrapT = THREE.RepeatWrapping; res(t); }, undefined, () => res(null)))); return texs.get(file); }
const geos = new Map();
function geo(name) { if (!geos.has(name)) { const d = DATA[name], g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(d.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(d.u, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(d.n, 3)); g.setIndex(d.i); geos.set(name, g); } return geos.get(name); }
export async function buildModPieces(L, base, R) {
  const fit = await loadMod(base), e = fit[layoutKey(L)]; if (!e) return null;
  const [td, tl, tm] = await Promise.all([tex(base, 'd' + e.t + '.webp', R), tex(base, 'l' + e.t + '.webp', R), tex(base, 'm' + e.t + '.webp', R)]);
  const md = new THREE.MeshStandardMaterial({ map: td, color: td ? 0xffffff : 0x888888, roughness: .85, metalness: .12, side: THREE.DoubleSide }), ml = new THREE.MeshStandardMaterial({ map: tl, color: tl ? 0xffffff : 0x888888, roughness: .8, metalness: .2, side: THREE.DoubleSide });
  const g = new THREE.Group();
  for (const f of e.f) { const m = new THREE.Mesh(geo(f.p), f.c === 'd' ? md : ml); m.rotation.y = -f.a * Math.PI / 180; m.position.set(f.x, 0, f.y); m.castShadow = true; m.receiveShadow = true; g.add(m); }
  return { group: g, mat: tm };
}
