import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
// Vista 3D del tablero (60x44 pulgadas, x largo, y ancho; y del motor -> z de three). Solo visual: no alimenta al motor.
// Altura de las características: PROVISIONAL (visual) hasta medirla en el kit; el motor no la usa.
export function createBoard3D(canvas, layoutData) {
  const R = new THREE.WebGLRenderer({ canvas, antialias: true }); R.setPixelRatio(Math.min(devicePixelRatio, 2));
  const S = new THREE.Scene(); S.background = new THREE.Color(0x15171a);
  const cam = new THREE.PerspectiveCamera(45, 1, 0.1, 400); cam.position.set(30, 55, 75);
  const ctl = new OrbitControls(cam, canvas); ctl.target.set(30, 0, 22); ctl.maxPolarAngle = Math.PI / 2.05; ctl.update();
  S.add(new THREE.HemisphereLight(0xffffff, 0x445544, 1.1)); const sun = new THREE.DirectionalLight(0xffffff, 1.4); sun.position.set(20, 60, 10); S.add(sun);
  const board = new THREE.Mesh(new THREE.PlaneGeometry(60, 44), new THREE.MeshLambertMaterial({ color: 0x3a4236 })); board.rotation.x = -Math.PI / 2; board.position.set(30, 0, 22); S.add(board);
  const shape = p => new THREE.Shape(p.map(([x, y]) => new THREE.Vector2(x, y)));
  const flat = (p, col, y, op) => { const m = new THREE.Mesh(new THREE.ShapeGeometry(shape(p)), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, side: THREE.DoubleSide })); m.rotation.x = Math.PI / 2; m.position.y = y; return m; };
  const dyn = new THREE.Group(), stat = new THREE.Group(); S.add(stat, dyn);
  function setLayout(L) {
    stat.clear();
    for (const z of [0, 1]) (L.zones[z] || []).forEach(p => stat.add(flat(p, z ? 0x3060c0 : 0xc03030, 0.02, 0.28)));
    for (const a of L.areas || []) {
      (a.polys || [a.poly]).forEach(p => stat.add(flat(p, 0xcccc99, 0.03, 0.12)));
      for (const f of a.features || []) { const h = f.height != null ? f.height : (f.category === 'dense' ? 3 : 1.2); const g = new THREE.ExtrudeGeometry(shape(f.poly), { depth: h, bevelEnabled: false });
        const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: f.category === 'dense' ? 0x6b6f75 : 0x9c8a55, transparent: f.height == null, opacity: f.height == null ? 0.85 : 1 })); m.rotation.x = Math.PI / 2; m.position.y = h; stat.add(m); }
    }
    for (const o of L.objectives) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.1, 32), new THREE.MeshLambertMaterial({ color: o.role === 'home0' ? 0xff5555 : o.role === 'home1' ? 0x5588ff : 0xffcc44 })); c.position.set(o.x, 0.06, o.y); stat.add(c); }
  }
  function setUnits(units) {
    dyn.clear();
    for (const u of units) for (const m of u.models) { if (m.destroyed || m.x == null || m.onBattlefield === false) continue;
      const h = Math.max(0.6, Math.min(3, (m.h || 1.2))), c = new THREE.Mesh(new THREE.CylinderGeometry(m.r || .6, m.r || .6, h, 20), new THREE.MeshLambertMaterial({ color: u.owner ? 0x4488ff : 0xee4444 })); c.position.set(m.x, (m.z || 0) + h / 2, m.y); dyn.add(c); }
  }
  function resize() { const w = canvas.clientWidth || 800, h = canvas.clientHeight || 500; R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
  function loop() { resize(); ctl.update(); R.render(S, cam); requestAnimationFrame(loop); }
  setLayout(layoutData); loop();
  return { setLayout, setUnits, scene: S, camera: cam };
}
