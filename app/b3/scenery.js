// Escenografía de campaña (mods TTS de Miron_Kalal): escena convertida (scene.json + geo.bin + tex/*.webp).
// Espacio Unity (mallas OBJ ya con x negada); se coloca con el mismo desplazamiento que el terreno LCT: (x+30, z+22).
import * as THREE from 'three';
const CENTER = { imperial_factory: [0, 0], hive_walls: [-29, 41] }; // centro del tablero 60x44 dentro de la escena (coordenadas TTS)
const CACHE = new Map();
export async function buildScenery(key, base, R, layout) {
  const root = base + 'scn/' + key + '/';
  let ent = CACHE.get(root); if (!ent) { ent = Promise.all([fetch(root + 'scene.json').then(r => r.json()), fetch(root + 'geo.bin').then(r => r.arrayBuffer())]); CACHE.set(root, ent); }
  const [sc, buf] = await ent;
  const G = sc.meshes.map(e => {
    let o = e.o; const g = new THREE.BufferGeometry(), f = (n, k) => { const a = new Float32Array(buf, o, n * k); o += n * k * 4; return a; };
    g.setAttribute('position', new THREE.BufferAttribute(f(e.n, 3), 3)); if (e.hn) g.setAttribute('normal', new THREE.BufferAttribute(f(e.n, 3), 3)); if (e.hu) g.setAttribute('uv', new THREE.BufferAttribute(f(e.n, 2), 2));
    g.setIndex(new THREE.BufferAttribute(new Uint32Array(buf, o, e.i), 1)); if (!e.hn) g.computeVertexNormals(); return g;
  });
  const TL = new THREE.TextureLoader(), TX = new Map(), an = R.capabilities.getMaxAnisotropy();
  const tex = n => { if (!TX.has(n)) { const t = TL.load(root + 'tex/' + n.replace(/\.png$/, '.webp')); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = an; TX.set(n, t); } return TX.get(n); };
  const g = new THREE.Group(); const [cx, cz] = CENTER[key] || [0, 0]; g.position.set(30 - cx, 0, 22 - cz);
  const MM = new Map();
  for (const i of sc.inst) {
    if (layout && i.L && i.L !== layout) continue;   // temáticas LCT: una sola escena con las 45 disposiciones
    const fm = i.f && i.f.mode || 0, key2 = i.t + '|' + i.c.join(',') + '|' + (i.f && i.f.a < 1 ? 1 : 0) + '|' + fm;
    let m = MM.get(key2);
    if (!m) { m = new THREE.MeshStandardMaterial({ color: new THREE.Color(i.c[0], i.c[1], i.c[2]), roughness: .9, metalness: 0, side: THREE.DoubleSide, alphaTest: fm === 1 ? (i.f.cut ?? .5) : (i.f && i.f.a < 1) ? .3 : 0 }); if (fm >= 2) { m.transparent = true; m.depthWrite = false; m.alphaTest = .01; }   // Standard Shader «Transparent/Fade» de Unity (p. ej. placas de Battlemaster)
      if (i.t) m.map = tex(i.t); MM.set(key2, m); }
    const o = new THREE.Mesh(G[i.m], m); o.matrixAutoUpdate = false; o.matrix.fromArray(i.M); o.matrixWorldNeedsUpdate = true;
    const px = i.M[12], pz = i.M[14]; o.castShadow = fm < 2 && Math.abs(px) < 36 && Math.abs(pz) < 28; if (fm >= 2) o.renderOrder = 2; o.receiveShadow = true; g.add(o);
  }
  return g;
}
