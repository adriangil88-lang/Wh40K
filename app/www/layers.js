/* Capas del tablero (objetivos, zonas, alcances) y ficha de unidad (pulsación larga sobre una unidad).
   WHLayers.init({ c3, stage, B3, game: () => game, layout: () => L, pick: e => [x,y] }) */
(function () {
  const KEY = 'wh40k_layers'; let st = { obj: true, zones: false, range: true }; try { Object.assign(st, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} };
  const COL = ['#e8453c', '#4a82ff'];
  let O = null, cv = null, g2 = null, sel = null, raf = 0;
  const alive = u => (u.models || []).filter(m => !m.destroyed && m.onBattlefield !== false && Number.isFinite(m.x));
  function proj(x, y, z) {   // tablero (x,y) → píxeles del lienzo 3D
    const cam = O.B3.camera; cam.updateMatrixWorld(); const V = cam.matrixWorldInverse.elements, P = cam.projectionMatrix.elements;
    const X = x, Y = z || 0, Z = y, vx = V[0] * X + V[4] * Y + V[8] * Z + V[12], vy = V[1] * X + V[5] * Y + V[9] * Z + V[13], vz = V[2] * X + V[6] * Y + V[10] * Z + V[14], vw = V[3] * X + V[7] * Y + V[11] * Z + V[15];
    const cx = P[0] * vx + P[4] * vy + P[8] * vz + P[12] * vw, cy = P[1] * vx + P[5] * vy + P[9] * vz + P[13] * vw, cw = P[3] * vx + P[7] * vy + P[11] * vz + P[15] * vw; if (cw <= 0) return null;
    return [(cx / cw * 0.5 + 0.5) * cv.width, (1 - (cy / cw * 0.5 + 0.5)) * cv.height];
  }
  function circle(x, y, r, stroke, fill, dash) {
    g2.beginPath(); let first = true; for (let i = 0; i <= 48; i++) { const a = i / 48 * Math.PI * 2, p = proj(x + Math.cos(a) * r, y + Math.sin(a) * r); if (!p) return; first ? g2.moveTo(p[0], p[1]) : g2.lineTo(p[0], p[1]); first = false; }
    if (fill) { g2.fillStyle = fill; g2.fill(); } g2.setLineDash(dash || []); g2.strokeStyle = stroke; g2.lineWidth = 2 * (window.devicePixelRatio || 1); g2.stroke(); g2.setLineDash([]);
  }
  function poly(pts, stroke, fill) { g2.beginPath(); pts.forEach(([x, y], i) => { const p = proj(x, y); if (p) i ? g2.lineTo(p[0], p[1]) : g2.moveTo(p[0], p[1]); }); g2.closePath(); if (fill) { g2.fillStyle = fill; g2.fill(); } g2.strokeStyle = stroke; g2.lineWidth = 2 * (window.devicePixelRatio || 1); g2.stroke(); }
  function draw() {
    raf = 0; if (!O) return; const r = O.c3.getBoundingClientRect(), dpr = window.devicePixelRatio || 1, w = Math.round(r.width * dpr), h = Math.round(r.height * dpr); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; cv.style.width = r.width + 'px'; cv.style.height = r.height + 'px'; }
    const g = O.game(), L = O.layout(); if (!g || !L) return schedule(); const cam = O.B3.camera; cam.updateMatrixWorld();
    const sig = cam.matrixWorld.elements.map(x => x.toFixed(2)).join() + '|' + cam.projectionMatrix.elements[0].toFixed(3) + '|' + w + 'x' + h + '|' + JSON.stringify(st) + '|' + ((g.scenario && g.scenario.objectives) || []).map(o => o.controller).join('') + '|' + (sel ? sel.id + ':' + alive(sel).map(m => m.x.toFixed(1) + m.y.toFixed(1)).join() : '');
    if (sig === draw.last) return schedule(); draw.last = sig;
    g2.clearRect(0, 0, w, h);
    if (st.zones && L.zones) [0, 1].forEach(z => (L.zones[z] || []).forEach(p => poly(p, COL[z] + 'cc', COL[z] + '22')));
    if (st.obj) for (const o of (g.scenario && g.scenario.objectives) || []) { const c = o.controller === 0 || o.controller === 1 ? COL[o.controller] : '#c9a24b'; circle(o.x, o.y, 3 + 0.79, c, c + '22', [8, 6]); const p = proj(o.x, o.y); if (p) { g2.fillStyle = c; g2.font = `bold ${13 * dpr}px system-ui`; g2.textAlign = 'center'; g2.fillText(o.id, p[0], p[1] - 6 * dpr); } }
    if (sel && st.range && sel.location === 'battlefield') { const ms = alive(sel); const M = Math.max(0, ...ms.map(m => +m.prof.M || 0)); const rg = Math.max(0, ...ms.flatMap(m => (m.weapons || []).filter(w => !w.melee && w.range !== 'Melee').map(w => +w.range || 0)));
      g2.save(); for (const m of ms) { circle(m.x, m.y, m.r + 2, '#ff9a3c88', null, [3, 4]); if (M) circle(m.x, m.y, m.r + M, '#6fd48baa', '#6fd48b0d'); if (rg) circle(m.x, m.y, m.r + rg, '#78a6ffaa', '#78a6ff08'); } g2.restore(); }
    schedule();
  }
  const schedule = () => { if (!raf && (st.obj || st.zones || sel)) raf = requestAnimationFrame(draw); };
  function card(u) {
    const ms = alive(u), m0 = (u.models || [])[0] || {}, pr = m0.prof || {}; const wmap = new Map(); for (const m of ms) for (const w of (m.weapons || [])) { const k = w.name + '|' + w.range; if (!wmap.has(k)) wmap.set(k, w); }
    const flags = []; if (u.battleShocked) flags.push('Battle-shocked'); const f = (u.flags || {}); if (f.advanced) flags.push('Avanzó'); const tf = O.game().tf ? O.game().tf(u) : {}; if (tf.advanced) flags.push('Avanzó este turno'); if (tf.fellBack) flags.push('Se retiró'); if (tf.actionStarted) flags.push('Realizando acción'); if (u.embarkedIn) flags.push('Embarcada');
    const lead = (u.sheet && u.sheet.leaders) || null;
    const ov = document.createElement('div'); ov.id = 'uc-ov'; ov.style.cssText = 'position:fixed;inset:0;z-index:98;background:#0007;display:flex;align-items:flex-end;justify-content:center'; document.body.appendChild(ov);
    const tw = [...wmap.values()].map(w => `<tr><td>${w.name}</td><td>${w.range === 'Melee' || w.melee ? 'Cuerpo' : w.range + '"'}</td><td>${w.A}</td><td>${w.skill}</td><td>${w.S}</td><td>${w.AP}</td><td>${w.D}</td><td class="ab">${(w.abilities || []).join(', ')}</td></tr>`).join('');
    const wounds = ms.reduce((t, m) => t + (m.wounds || 0), 0), wmax = ms.reduce((t, m) => t + ((m.prof && m.prof.W) || 0), 0);
    ov.innerHTML = `<div role="dialog" style="background:#1d2026;color:#e8e6df;border-top:2px solid ${COL[u.owner]};border-radius:14px 14px 0 0;max-width:640px;width:100%;max-height:82vh;overflow:auto;padding:14px 14px calc(env(safe-area-inset-bottom) + 14px);font:14px/1.35 system-ui"><style>#uc-ov table{width:100%;border-collapse:collapse;font-size:12.5px}#uc-ov td,#uc-ov th{padding:3px 5px;border-bottom:1px solid #2e333c;text-align:center}#uc-ov td:first-child,#uc-ov th:first-child,#uc-ov .ab{text-align:left}#uc-ov .st{display:flex;gap:6px;margin:8px 0}#uc-ov .st div{flex:1;background:#14161a;border:1px solid #2e333c;border-radius:8px;text-align:center;padding:4px}#uc-ov .st b{display:block;font-size:17px;color:#c9a24b}#uc-ov button{padding:10px 14px;margin:8px 8px 0 0;border-radius:8px;border:1px solid #c9a24b;background:#14161a;color:#e8e6df;font:inherit}</style>
<div style="font:700 20px 'Barlow Condensed','Arial Narrow',sans-serif;letter-spacing:.04em;text-transform:uppercase"><span style="color:${COL[u.owner]}">●</span> ${u.name}</div>
<div style="color:#9aa0ab">${u.owner === 0 ? 'Tuya' : 'Rival'} · ${ms.length}/${u.startingStrength || (u.models || []).length} modelos · heridas ${wounds}/${wmax}${u.points ? ' · ' + u.points + ' pts' : ''}${u.enhancement ? ' · ' + (u.enhancement.name || '') : ''}</div>
<div class="st">${['M', 'T', 'Sv', 'W', 'Ld', 'OC'].map(k => `<div><small>${k}</small><b>${pr[k] == null ? '–' : k === 'M' ? pr[k] + '"' : k === 'Sv' ? pr[k] + '+' : k === 'Ld' ? pr[k] + '+' : pr[k]}</b></div>`).join('')}${pr.InSv ? `<div><small>Inv</small><b>${pr.InSv}+</b></div>` : ''}</div>
${flags.length ? `<div style="color:#ffb86b">${flags.join(' · ')}</div>` : ''}
${tw ? `<table><tr><th>Arma</th><th>Alc.</th><th>A</th><th>HAB</th><th>F</th><th>PA</th><th>D</th><th>Hab.</th></tr>${tw}</table>` : ''}
<div style="color:#9aa0ab;margin-top:6px;font-size:12px">${(u.keywords || []).slice(0, 14).join(' · ')}</div>
<button id="uc-rng">${sel === u ? 'Ocultar alcances' : 'Mostrar alcances (verde: mover · azul: disparo)'}</button><button id="uc-x">Cerrar</button></div>`;
    ov.onclick = e => { if (e.target === ov) ov.remove(); }; ov.querySelector('#uc-x').onclick = () => ov.remove();
    ov.querySelector('#uc-rng').onclick = () => { sel = sel === u ? null : u; st.range = true; ov.remove(); schedule(); };
  }
  function unitAt(e) { const g = O.game(), p = O.pick(e); if (!g || !p) return null; let best = null, bd = 1e9; for (const u of g.units) { if (u.location !== 'battlefield') continue; for (const m of alive(u)) { const d = Math.hypot(m.x - p[0], m.y - p[1]) - (m.r || 0.6); if (d < bd) { bd = d; best = u; } } } return bd < 0.8 ? best : null; }
  function bindPress() {
    let t = null, sx = 0, sy = 0, ev = null; const c = O.c3; const cancel = () => { clearTimeout(t); t = null; };
    c.addEventListener('pointerdown', e => { sx = e.clientX; sy = e.clientY; ev = { clientX: e.clientX, clientY: e.clientY }; cancel(); t = setTimeout(() => { t = null; const u = unitAt(ev); if (u) { try { navigator.vibrate && navigator.vibrate(15); } catch (e) {} card(u); } }, 520); });
    c.addEventListener('pointermove', e => { if (t && Math.hypot(e.clientX - sx, e.clientY - sy) > 10) cancel(); }); ['pointerup', 'pointercancel', 'pointerleave'].forEach(n => c.addEventListener(n, cancel));
    c.addEventListener('contextmenu', e => { e.preventDefault(); const u = unitAt(e); if (u) card(u); });
  }
  function toggleMenu(btn) {
    const ov = document.createElement('div'); ov.style.cssText = 'position:fixed;inset:0;z-index:100;background:#0007;display:flex;align-items:flex-end;justify-content:center'; document.body.appendChild(ov); ov.onclick = e => { if (e.target === ov) ov.remove(); };
    const row = (k, t, s) => `<label style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 0;border-bottom:1px solid #2e333c"><span>${t}<small style="display:block;color:#9aa0ab">${s}</small></span><input type="checkbox" data-k="${k}" ${st[k] ? 'checked' : ''} style="width:22px;height:22px"></label>`;
    ov.innerHTML = `<div role="dialog" style="background:#1d2026;color:#e8e6df;border-top:2px solid #c9a24b;border-radius:14px 14px 0 0;max-width:560px;width:100%;padding:14px 14px calc(env(safe-area-inset-bottom) + 14px);font:14px system-ui"><div style="font:700 20px 'Arial Narrow',sans-serif;text-transform:uppercase;margin-bottom:4px">Capas del tablero</div>${row('obj', 'Objetivos', 'Alcance de 3" y quién los controla')}${row('zones', 'Zonas de despliegue', 'Rojo: tú · azul: rival')}${row('range', 'Alcances de la unidad', 'Al elegir «Mostrar alcances» en la ficha (pulsación larga sobre una unidad)')}<button style="width:100%;margin-top:12px;padding:12px;border-radius:9px;border:1px solid #c9a24b;background:#c9a24b;color:#14161a;font:inherit;font-weight:700">Cerrar</button></div>`;
    ov.querySelectorAll('input').forEach(i => i.onchange = () => { st[i.dataset.k] = i.checked; save(); schedule(); }); ov.querySelector('button').onclick = () => ov.remove();
  }
  window.WHLayers = { init(o) { O = o; cv = document.createElement('canvas'); cv.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none;z-index:2'; o.stage.appendChild(cv); g2 = cv.getContext('2d'); bindPress(); schedule(); window.addEventListener('resize', schedule); setInterval(schedule, 600); }, menu: toggleMenu, card, refresh: schedule };
})();
