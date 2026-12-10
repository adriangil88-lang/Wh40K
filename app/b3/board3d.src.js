import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { makeTextures, buildTerrain, buildTable, groundMaterial } from './terrain.js';
import { buildModPieces } from './modterrain.js';
import { buildScenery } from './scenery.js';
// Vista 3D del tablero (60x44 pulgadas, x largo, y ancho; y del motor -> z de three). Solo visual: no alimenta al motor.
// Altura de las características: PROVISIONAL (visual) hasta medirla en el kit; el motor no la usa.
export function createBoard3D(canvas, layoutData, opts = {}) {
  const R = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); R.setPixelRatio(Math.min(devicePixelRatio, 3));
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.toneMapping = THREE.NoToneMapping; R.toneMappingExposure = 1;   // colores de las texturas del mod sin tone mapping (como en TTS) R.outputColorSpace = THREE.SRGBColorSpace;
  const S = new THREE.Scene(); S.background = new THREE.Color(0x0b0d10); { const pm = new THREE.PMREMGenerator(R); S.environment = pm.fromScene(new RoomEnvironment(), .04).texture; S.environmentIntensity = .22; }
  const cam = new THREE.PerspectiveCamera(40, 1, 0.1, 600); cam.position.set(30, 46, 64);
  const ctl = new OrbitControls(cam, canvas); ctl.target.set(30, 0, 22); ctl.maxPolarAngle = Math.PI / 2.05; ctl.minDistance = 6; ctl.maxDistance = 140; ctl.enableDamping = true; ctl.dampingFactor = .08; ctl.update();
  S.add(new THREE.HemisphereLight(0xffffff, 0x9a9a9a, 1.3)); const sun = new THREE.DirectionalLight(0xffffff, 2.0); sun.position.set(-8, 62, 58); sun.target.position.set(30, 0, 22); S.add(sun, sun.target);
  sun.castShadow = true; { const mob = /Android|iPhone|iPad/i.test(navigator.userAgent), sh = sun.shadow; sh.mapSize.set(mob ? 4096 : 8192, mob ? 4096 : 8192); const c = sh.camera; c.left = -46; c.right = 46; c.top = 46; c.bottom = -46; c.near = 10; c.far = 160; sh.bias = -.0004; sh.normalBias = .035; sh.radius = 2.2; }
  const TX = makeTextures(R, opts.base || ''); S.add(buildTable(TX));
  const board = new THREE.Mesh(new THREE.PlaneGeometry(60, 44), groundMaterial(TX)); board.rotation.x = -Math.PI / 2; board.position.set(30, 0, 22); board.receiveShadow = true; S.add(board);
  const shape = p => new THREE.Shape(p.map(([x, y]) => new THREE.Vector2(x, y)));
  const flat = (p, col, y, op) => { const g = new THREE.Group(), m = new THREE.Mesh(new THREE.ShapeGeometry(shape(p)), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); m.rotation.x = Math.PI / 2; m.position.y = y; g.add(m);
    if (op > .2) { const ln = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(p.map(([x, z]) => new THREE.Vector3(x, y + .004, z))), new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: .9 })); g.add(ln); } return g; };
  const dyn = new THREE.Group(), stat = new THREE.Group(); S.add(stat, dyn);
  let lgen = 0;
  function setLayout(L) {
    stat.clear();
    for (const z of [0, 1]) (L.zones[z] || []).forEach(p => stat.add(flat(p, z ? 0x3a6fd8 : 0xd03a3a, 0.11, 0.2)));
    const myL = ++lgen; board.material = groundMaterial(TX); stat.add(buildTerrain(L, TX, { skip: true }));
    if (opts.scenery || opts.theme) { board.visible = false; buildScenery(opts.scenery || ('theme_' + opts.theme), opts.base || '', R, opts.scenery ? null : L.k).then(sg => { if (myL === lgen) stat.add(sg); }).catch(e => { console.warn('scenery', e); board.visible = true; }); } else { board.visible = true;
    buildModPieces(L, opts.base || '', R).then(r => { if (myL !== lgen) return; if (r) { stat.add(r.group); if (r.mat) { const gm = new THREE.MeshStandardMaterial({ map: r.mat, roughness: .92, metalness: 0 }); board.material = gm; } } else stat.add(buildTerrain(L, TX)); }).catch(() => { if (myL === lgen) stat.add(buildTerrain(L, TX)); }); }
    for (const o of L.objectives) { const col = o.role === 'home0' ? 0xff5555 : o.role === 'home1' ? 0x5588ff : 0xffcc44, c = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.14, 48), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: .35, roughness: .4, metalness: .5 })); c.position.set(o.x, 0.07, o.y); c.castShadow = c.receiveShadow = true; stat.add(c); const rg = new THREE.Mesh(new THREE.TorusGeometry(3, .04, 8, 96), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .55 })); rg.rotation.x = Math.PI / 2; rg.position.set(o.x, 0.05, o.y); stat.add(rg); }
  }
  // ---- mallas reales (m/<id>.bin + t/<id>.webp, partes en data/u3d.json por índice de catálogo) ----
  const base = opts.base || '', pieces = new Map(), texs = new Map(), tmpl = new Map(); let U3 = null, U3p = null, last = []; let MY = {}; fetch(base + 'data/mesh_yaw.json').then(r => r.json()).then(d => { MY = d; }).catch(() => {});
  const inf = u8 => { const ds = new DecompressionStream('deflate-raw'), w = ds.writable.getWriter(); w.write(u8); w.close(); return new Response(ds.readable).arrayBuffer(); };
  async function parse(buf) {
    const dv = new DataView(buf), glen = dv.getUint32(0, true), nv = dv.getUint32(4, true), nt = dv.getUint32(8, true), fl = dv.getUint8(12), hu = fl & 1, big = fl & 2, f = new Float32Array(buf.slice(17, 57));
    const u8 = new Uint8Array(await inf(new Uint8Array(buf, 57, glen))); let o = 0;
    const pl = (n, w = 2) => { const r = new Int32Array(n); for (let i = 0; i < n; i++) { const v = u8[o + i] | (u8[o + n + i] << 8) | (w > 2 ? u8[o + 2 * n + i] << 16 : 0); r[i] = (v >>> 1) ^ -(v & 1); } o += n * w; return r; };
    const w = big ? 3 : 2, d0 = pl(nt, w), d1 = pl(nt, w), d2 = pl(nt, w), ix = new Uint32Array(nt * 3); let a0 = 0;
    for (let i = 0; i < nt; i++) { a0 += d0[i]; ix[i * 3] = a0; ix[i * 3 + 1] = a0 + d1[i]; ix[i * 3 + 2] = a0 + d2[i]; }
    const P = new Float32Array(nv * 3), UV = new Float32Array(nv * 2);
    for (let k = 0; k < 3; k++) { const c = pl(nv); let s = 0; for (let i = 0; i < nv; i++) { s = (s + c[i]) & 65535; P[i * 3 + k] = f[k] + s / 65535 * f[3 + k]; } }
    if (hu) for (let k = 0; k < 2; k++) { const c = pl(nv); let s = 0; for (let i = 0; i < nv; i++) { s = (s + c[i]) & 65535; UV[i * 2 + k] = f[6 + k] + s / 65535 * f[8 + k]; } }
    return { P, UV, ix, nv };
  }
  const getPiece = i => { if (!pieces.has(i)) pieces.set(i, fetch(base + 'm/' + i + '.bin').then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(parse).catch(() => null)); return pieces.get(i); };
  const getTex = i => { if (i < 0) return Promise.resolve(null); if (!texs.has(i)) texs.set(i, fetch(base + 't/' + i + '.webp').then(r => r.blob()).then(b => createImageBitmap(b, { imageOrientation: 'flipY' })).then(im => { const t = new THREE.Texture(im); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = R.capabilities.getMaxAnisotropy(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.flipY = false; t.needsUpdate = true; return t; }).catch(() => null)); return texs.get(i); };
  function mk(p, M, col, tex) {
    const P = new Float32Array(p.P); if (M) for (let i = 0; i < p.nv; i++) { const x = p.P[i * 3], y = p.P[i * 3 + 1], z = p.P[i * 3 + 2]; P[i * 3] = M[0] * x + M[1] * y + M[2] * z + M[3]; P[i * 3 + 1] = M[4] * x + M[5] * y + M[6] * z + M[7]; P[i * 3 + 2] = M[8] * x + M[9] * y + M[10] * z + M[11]; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.BufferAttribute(p.UV, 2)); g.setIndex(new THREE.BufferAttribute(p.ix, 1)); g.computeVertexNormals();
    return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: tex || null, color: tex ? 0xffffff : new THREE.Color(...(col || [.8, .8, .8])), roughness: .75, metalness: .1, side: THREE.DoubleSide }));
  }
  async function template(ci) {
    if (tmpl.has(ci)) return tmpl.get(ci);
    const pr = (async () => { if (!U3p) U3p = fetch(base + 'data/u3d.json').then(r => r.json()).then(d => { U3 = d; }); await U3p; const parts = U3[ci] || [];
      const ps = await Promise.all(parts.map(q => Promise.all([getPiece(q[0]), getTex(q[1])]))), grp = new THREE.Group();
      ps.forEach((p, k) => { if (p[0]) grp.add(mk(p[0], parts[k][2] || null, parts[k][3] || null, p[1])); });
      if (!grp.children.length) return null; const bb = new THREE.Box3().setFromObject(grp);
      // frente de la miniatura: las poses sostienen armas/cuerpo hacia delante, así que el centro de masa de la parte alta se desplaza respecto al centro de la peana
      let yaw0 = 0, conf = 0; { const H = bb.max.y - bb.min.y, lo = bb.min.y + .05 * H, hi = bb.min.y + .3 * H; let bx = 0, bz = 0, bn = 0, ux = 0, uz = 0, un = 0;
        grp.traverse(o => { if (!o.isMesh) return; const a = o.geometry.attributes.position; for (let i = 0; i < a.count; i += 2) { const x = a.getX(i), y = a.getY(i), z = a.getZ(i); if (y < lo) { bx += x; bz += z; bn++; } else if (y > hi) { ux += x; uz += z; un++; } } });
        if (bn > 20 && un > 20) { const ox = ux / un - bx / bn, oz = uz / un - bz / bn, sz = Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z, 1e-6); conf = Math.hypot(ox, oz) / sz; if (conf > .05) yaw0 = Math.atan2(ox, oz); } }
      grp.userData = { bb, yaw0, conf, ci }; return grp; })().catch(() => null);
    tmpl.set(ci, pr); return pr;
  }
  // orientación: cada miniatura mira al modelo enemigo más cercano (solo visual; las reglas de 40K no tienen arcos de frente)
  function facingOf(u, m) { let best = 1e9, ang = u.owner ? Math.PI / 2 : -Math.PI / 2; for (const v of last) { if (v.owner === u.owner) continue; for (const e of v.models) { if (e.destroyed || e.x == null || e.onBattlefield === false) continue; const d = (e.x - m.x) ** 2 + (e.y - m.y) ** 2; if (d < best) { best = d; ang = Math.atan2(e.x - m.x, e.y - m.y); } } } return ang; }
  let gen = 0;
  async function setUnits(units, hl) {
    last = units; const HL = hl instanceof Set ? hl : new Set(hl || []); const my = ++gen; dyn.clear();
    for (const u of units) { const ci = opts.meshIndex ? opts.meshIndex(u.name) : -1, T = ci >= 0 ? await template(ci) : null; if (my !== gen) return;
      for (const m of u.models) { if (m.destroyed || m.x == null || m.onBattlefield === false) continue;
        const r = m.r || .6, team = u.owner ? 0x4488ff : 0xee4444, ring = new THREE.Mesh(new THREE.CylinderGeometry(r, r, .08, 28), new THREE.MeshLambertMaterial({ color: team })); ring.position.set(m.x, (m.z || 0) + .04, m.y); ring.receiveShadow = true; dyn.add(ring);
        if (HL.has(u)) { const hr = new THREE.Mesh(new THREE.RingGeometry(r * 1.12, r * 1.5, 40), new THREE.MeshBasicMaterial({ color: 0xffe27a, side: THREE.DoubleSide, transparent: true, opacity: .95, depthTest: false })); hr.rotation.x = -Math.PI / 2; hr.position.set(m.x, (m.z || 0) + .16, m.y); hr.renderOrder = 10; dyn.add(hr); }
        if (T) { const bb = T.userData.bb, sz = new THREE.Vector3(); bb.getSize(sz); const k = (2 * r) / Math.max(sz.x, sz.z, 1e-6) * 1.1, o = T.clone(true); o.scale.setScalar(k);
          const c = new THREE.Vector3(); bb.getCenter(c); const pv = new THREE.Group(); pv.add(o); o.position.set(-c.x * k, .12 - bb.min.y * k, -c.z * k); pv.position.set(m.x, m.z || 0, m.y); pv.rotation.y = facingOf(u, m) - (r <= 1.05 && !((m.keywords || u.keywords || []).some(k => /^(VEHICLE|MONSTER|AIRCRAFT|WALKER|TITANIC)$/i.test(k))) ? (T.userData.yaw0 || 0) : 0) + (MY[T.userData.ci] || 0) * Math.PI / 2;  pv.traverse(x => { if (x.isMesh) { x.castShadow = true; x.receiveShadow = true; } }); dyn.add(pv); }
        else { const h = Math.max(0.6, Math.min(3, (m.h || 1.2))), c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 20), new THREE.MeshLambertMaterial({ color: team })); c.position.set(m.x, (m.z || 0) + h / 2, m.y); dyn.add(c); } } }
  }
  function resize() { const w = canvas.clientWidth || 800, h = canvas.clientHeight || 500; R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
  /* plano cercano dinámico: con near fijo 0.1 la precisión de profundidad de móviles hundía las miniaturas y hacía desaparecer las zonas */
  function loop() { resize(); ctl.update(); { const d = cam.position.distanceTo(ctl.target), nr = Math.min(10, Math.max(0.4, d * 0.08)); if (Math.abs(nr - cam.near) > 0.08 * cam.near) { cam.near = nr; cam.far = Math.max(220, d * 6); cam.updateProjectionMatrix(); } } R.render(S, cam); requestAnimationFrame(loop); }
  setLayout(layoutData); loop();
  return { setLayout, setUnits, scene: S, camera: cam, controls: ctl };
}
