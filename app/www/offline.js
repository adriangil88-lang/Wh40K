/* Modo sin conexión: panel de descarga de archivos + estado global.
   window.WHOffline = { init(), open(), chip(el), state() }
   Dos backends con la misma interfaz:
     · web  → service worker (sw.js) + Cache API 'wh40k-files'
     · escritorio (Electron) → window.WHDesktop (preload) que sincroniza una carpeta local con el repositorio de GitHub */
(function () {
  const FILES = 'wh40k-files', META = 'wh40k-meta';
  const fmt = b => b >= 1e9 ? (b / 1e9).toFixed(2) + ' GB' : b >= 1e6 ? (b / 1e6).toFixed(0) + ' MB' : Math.max(1, Math.round(b / 1e3)) + ' KB';
  const listeners = new Set(); let S = { ready: false, supported: true, online: navigator.onLine, manifest: null, have: {}, busy: false, cancel: false, prog: null, msg: '', update: false, desktop: !!window.WHDesktop, persisted: null, quota: null };
  const emit = () => listeners.forEach(f => { try { f(S); } catch (e) {} });
  const base = new URL('./', location.href).href;

  // ---------- backend web ----------
  const Web = {
    async init() {
      if (!('serviceWorker' in navigator) || !window.caches || !/^https?:$/.test(location.protocol)) { S.supported = false; return; }
      try { await navigator.serviceWorker.register('sw.js'); } catch (e) { S.supported = false; S.msg = 'No se pudo registrar el service worker: ' + e.message; return; }
      if (navigator.storage && navigator.storage.persist) { try { S.persisted = await navigator.storage.persisted() || await navigator.storage.persist(); } catch (e) {} }
    },
    async manifest(net) {   // red primero (para detectar actualizaciones); si no hay, la copia guardada
      const meta = await caches.open(META);
      if (net !== false) { try { const r = await fetch('assets.json?_=' + Date.now(), { cache: 'no-store' }); if (r.ok) { const j = await r.json(); return { m: j, fresh: true }; } } catch (e) {} }
      const r = await meta.match('assets.json'); return { m: r ? await r.json() : null, fresh: false };
    },
    async saveManifest(m) { const meta = await caches.open(META); await meta.put('assets.json', new Response(JSON.stringify(m))); const c = await navigator.serviceWorker.getRegistration(); if (c && c.active) c.active.postMessage({ t: 'manifest-changed' }); },
    async haveMap() { const meta = await caches.open(META), r = await meta.match('have.json'); return r ? r.json() : {}; },
    async saveHave(h) { const meta = await caches.open(META); await meta.put('have.json', new Response(JSON.stringify(h))); },
    async has(p) { const c = await caches.open(FILES); return !!(await c.match(p)); },
    async fetchOne(f, m) {
      let res = null; try { res = await fetch(f.p + '?h=' + f.h, { cache: 'no-store' }); if (!res.ok) res = null; } catch (e) {}
      if (!res && m.remote) { res = await fetch(m.remote + f.p, { mode: 'cors' }); if (!res.ok) throw new Error(f.p + ' ' + res.status); }
      if (!res) throw new Error('sin respuesta ' + f.p);
      const blob = await res.blob(); if (f.s && blob.size !== f.s) throw new Error(`${f.p}: tamaño ${blob.size} ≠ ${f.s}`);
      const c = await caches.open(FILES); await c.put(f.p, new Response(blob, { headers: { 'Content-Type': res.headers.get('Content-Type') || 'application/octet-stream' } })); return blob.size;
    },
    async remove(paths) { const c = await caches.open(FILES); for (const p of paths) await c.delete(p); },
    async estimate() { try { return navigator.storage && navigator.storage.estimate ? await navigator.storage.estimate() : null; } catch (e) { return null; } }
  };
  // ---------- backend escritorio ----------
  const Desk = {
    async init() {}, async manifest(net) { const r = await window.WHDesktop.manifest(net !== false); return r; },
    async saveManifest(m) { await window.WHDesktop.saveManifest(m); }, async haveMap() { return window.WHDesktop.have(); }, async saveHave(h) { await window.WHDesktop.saveHave(h); },
    async has() { return true; }, async fetchOne(f, m) { return window.WHDesktop.fetchOne(f, m); }, async remove(p) { return window.WHDesktop.remove(p); }, async estimate() { return window.WHDesktop.estimate ? window.WHDesktop.estimate() : null; }
  };
  const B = window.WHDesktop ? Desk : Web;

  // ---------- lógica común ----------
  function groupStats(id) {
    const m = S.manifest; if (!m) return null; const fl = m.files.filter(f => f.g === id); let n = 0, bytes = 0, stale = 0, tb = 0;
    for (const f of fl) { tb += f.s; const h = S.have[f.p]; if (h === f.h) { n++; bytes += f.s; } else if (h) stale++; }
    return { id, total: fl.length, have: n, stale, bytes, totalBytes: tb, done: n === fl.length };
  }
  function overall() { const m = S.manifest; if (!m) return null; const gs = m.groups.map(g => groupStats(g.id)); const t = gs.reduce((a, g) => a + g.totalBytes, 0), h = gs.reduce((a, g) => a + g.bytes, 0); return { done: gs.every(g => g.done), pct: t ? h / t : 1, bytes: h, totalBytes: t, groups: gs, coreDone: (gs.find(g => g.id === 'core') || {}).done }; }
  async function refresh(net) {
    S.online = navigator.onLine; const { m, fresh } = await B.manifest(net);
    if (m) {
      const prev = await B.manifest(false).then(r => r.m).catch(() => null);
      S.manifest = m; S.have = await B.haveMap();
      S.update = !!(prev && prev.version !== m.version && fresh && Object.keys(S.have).length > 0);   // hay versión nueva en el servidor respecto a la guardada
      S.lastCheck = fresh ? Date.now() : S.lastCheck;
      if (!prev || !Object.keys(S.have).length) { await B.saveManifest(m); S.update = false; }
    }
    S.ready = true; const e = await B.estimate(); if (e) S.quota = e; emit();
  }
  async function download(ids, opts = {}) {
    if (S.busy) return; const m = S.manifest; if (!m) return; S.busy = true; S.cancel = false; S.msg = '';
    const want = new Set(ids || m.groups.map(g => g.id)); const todo = m.files.filter(f => want.has(f.g) && S.have[f.p] !== f.h);
    const total = todo.reduce((a, f) => a + f.s, 0); let done = 0, nfail = 0, i = 0, lastSave = 0; S.prog = { total, done: 0, n: todo.length, k: 0, fail: 0 }; emit();
    const worker = async () => {
      while (!S.cancel) {
        const f = todo[i++]; if (!f) break;
        for (let a = 0; a < 3 && !S.cancel; a++) {
          try { await B.fetchOne(f, m); S.have[f.p] = f.h; done += f.s; S.prog = { total, done, n: todo.length, k: S.prog.k + 1, fail: nfail }; break; }
          catch (e) { if (a === 2) { nfail++; S.msg = 'Error: ' + e.message; S.prog.fail = nfail; } else await new Promise(r => setTimeout(r, 500 * (a + 1))); }
        }
        if (Date.now() - lastSave > 2000) { lastSave = Date.now(); await B.saveHave(S.have); emit(); }
      }
    };
    try { await Promise.all(Array.from({ length: opts.concurrency || 6 }, worker)); } finally {
      await B.saveHave(S.have);
      // al terminar todo: borrar lo que ya no está en el manifiesto y fijar esta versión como la instalada
      if (!S.cancel && !nfail) { const keep = new Set(m.files.map(f => f.p)), stale = Object.keys(S.have).filter(p => !keep.has(p)); if (stale.length) { await B.remove(stale); stale.forEach(p => delete S.have[p]); await B.saveHave(S.have); } await B.saveManifest(m); S.update = false; S.msg = ''; }
      S.busy = false; S.prog = null; S.cancel = false; await refresh(false);
    }
  }
  async function wipe() { const m = S.manifest; if (!m || S.busy) return; await B.remove(Object.keys(S.have)); S.have = {}; await B.saveHave({}); await refresh(false); }

  // ---------- interfaz ----------
  const css = `#wo-ov{position:fixed;inset:0;z-index:100;background:#000a;display:flex;align-items:flex-end;justify-content:center}#wo-ov .box{background:#1d2026;color:#e8e6df;border:1px solid #2e333c;border-radius:14px 14px 0 0;width:100%;max-width:560px;max-height:90vh;overflow:auto;padding:16px 16px calc(env(safe-area-inset-bottom) + 16px);font:14px/1.35 system-ui,sans-serif}
#wo-ov h2{margin:0 0 4px;font:700 22px "Barlow Condensed","Arial Narrow",sans-serif;letter-spacing:.04em;text-transform:uppercase}#wo-ov .sub{color:#9aa0ab;margin:0 0 10px}
#wo-ov .g{border:1px solid #2e333c;border-radius:10px;padding:10px;margin:8px 0;background:#14161a}#wo-ov .g b{font-size:15px}#wo-ov .bar{height:8px;border-radius:5px;background:#2e333c;margin:6px 0;overflow:hidden}#wo-ov .bar i{display:block;height:100%;background:#c9a24b;transition:width .3s}#wo-ov .bar i.ok{background:#4bb06a}
#wo-ov .row{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}#wo-ov button{flex:1;min-width:120px;padding:12px;border-radius:9px;border:1px solid #2e333c;background:#14161a;color:#e8e6df;font:inherit}#wo-ov button.main{background:#c9a24b;border-color:#c9a24b;color:#14161a;font-weight:700}#wo-ov button:disabled{opacity:.45}
#wo-ov .m{color:#9aa0ab;font-size:12.5px}#wo-ov .w{color:#ffb86b}#wo-ov .ok{color:#6fd48b}
.wo-chip{border:1px solid #2e333c;background:#14161a;color:#e8e6df;border-radius:999px;padding:4px 10px;font:inherit;font-size:13px;white-space:nowrap}.wo-chip.ok{color:#6fd48b}.wo-chip.w{color:#ffb86b}`;
  function addCss() { if (document.getElementById('wo-css')) return; const s = document.createElement('style'); s.id = 'wo-css'; s.textContent = css; document.head.appendChild(s); }
  function chipText() {
    if (!S.supported) return '⬇ Offline: no disponible aquí'; if (!S.ready || !S.manifest) return '⬇ Offline…'; const o = overall();
    if (S.busy && S.prog) return `⬇ ${Math.round(100 * (o.bytes + 0) / o.totalBytes)}%`; if (S.update) return '⬆ Actualización'; if (o.done) return '✓ Offline completo'; return `⬇ Offline ${Math.round(o.pct * 100)}%`;
  }
  function chipClass() { if (!S.manifest) return ''; const o = overall(); return S.update ? 'w' : o && o.done ? 'ok' : 'w'; }
  function chip(el, plain) { addCss(); const upd = () => { el.innerHTML = plain ? '<b>Modo sin conexión</b><small>' + chipText() + '</small>' : chipText(); el.className = (el.className.replace(/\b(ok|w|wo-chip)\b/g, '').trim() + (plain ? ' ' : ' wo-chip ') + chipClass()).trim(); }; listeners.add(upd); upd(); el.onclick = open; }
  let ov = null;
  function open() {
    addCss(); if (ov) return; ov = document.createElement('div'); ov.id = 'wo-ov'; document.body.appendChild(ov); ov.onclick = e => { if (e.target === ov) close(); };
    const draw = () => {
      if (!ov) return; const o = S.manifest ? overall() : null; const m = S.manifest;
      let h = `<div class="box"><h2>Modo sin conexión</h2><p class="sub">${S.desktop ? 'Los archivos se guardan en tu PC y se actualizan solos cuando cambia el repositorio.' : 'Descarga los archivos para jugar sin internet.'}</p>`;
      if (!S.supported) h += `<p class="w">Este navegador/ruta no permite el modo sin conexión (hace falta abrir la app por http(s) con service worker, o usar la app de escritorio).</p>`;
      else if (!m) h += `<p class="w">${S.online ? 'Cargando lista de archivos…' : 'Sin conexión y sin lista guardada: conéctate una vez para descargarla.'}</p>`;
      else {
        h += `<div class="g"><b>${o.done ? '<span class="ok">✓ Todo descargado</span>' : 'Descarga incompleta'}</b> · versión <code>${m.version}</code><div class="bar"><i class="${o.done ? 'ok' : ''}" style="width:${(o.pct * 100).toFixed(1)}%"></i></div><div class="m">${fmt(o.bytes)} de ${fmt(o.totalBytes)} (${(o.pct * 100).toFixed(1)} %)${S.update ? ' · <span class="w">hay una versión nueva del juego</span>' : ''}</div></div>`;
        if (S.prog) { const p = S.prog; h += `<div class="g"><b>Descargando…</b> ${p.k}/${p.n} archivos · ${fmt(p.done)} / ${fmt(p.total)}${p.fail ? ` · <span class="w">${p.fail} con error (se reintentan)</span>` : ''}<div class="bar"><i style="width:${p.total ? (100 * p.done / p.total).toFixed(1) : 100}%"></i></div></div>`; }
        for (const g of m.groups) { const s = groupStats(g.id); h += `<div class="g"><b>${g.title}</b> <span class="m">· ${s.have}/${s.total} archivos${s.stale ? ` · ${s.stale} desactualizados` : ''} · ${fmt(s.totalBytes)}</span><div class="bar"><i class="${s.done ? 'ok' : ''}" style="width:${s.totalBytes ? (100 * s.bytes / s.totalBytes).toFixed(1) : 100}%"></i></div><div class="row"><button data-g="${g.id}" ${S.busy || s.done ? 'disabled' : ''}>${s.done ? '✓ Completo' : s.have ? 'Continuar' : 'Descargar'}</button></div></div>`; }
        h += `<div class="row"><button class="main" id="wo-all" ${S.busy ? 'disabled' : ''}>${S.update ? 'Actualizar todo' : o.done ? 'Comprobar de nuevo' : 'Descargar todo'}</button>${S.busy ? '<button id="wo-stop">Pausar</button>' : ''}<button id="wo-chk" ${S.busy ? 'disabled' : ''}>Buscar actualizaciones</button></div>`;
        const q = S.quota; h += `<p class="m">${q && q.quota ? `Espacio usado por la app: ${fmt(q.usage || 0)} de ${fmt(q.quota)} disponibles. ` : ''}${S.persisted === false ? '<span class="w">El navegador podría borrar los datos si falta espacio (no se concedió almacenamiento persistente).</span> ' : S.persisted ? 'Almacenamiento persistente concedido. ' : ''}${S.online ? 'Con conexión.' : '<span class="w">Sin conexión.</span>'}${S.lastCheck ? ' Última comprobación: ' + new Date(S.lastCheck).toLocaleTimeString() + '.' : ''}</p>`;
        if (S.msg) h += `<p class="w">${S.msg}</p>`;
        h += `<div class="row"><button id="wo-wipe" ${S.busy ? 'disabled' : ''}>Borrar copia local</button><button id="wo-close">Cerrar</button></div>`;
      }
      if (!m) h += `<div class="row"><button id="wo-close">Cerrar</button></div>`;
      h += '</div>'; ov.innerHTML = h;
      const q = s => ov.querySelector(s); const on = (s, f) => { const e = q(s); if (e) e.onclick = f; };
      on('#wo-close', close); on('#wo-all', () => download()); on('#wo-stop', () => { S.cancel = true; }); on('#wo-chk', () => refresh(true)); on('#wo-wipe', async () => { if (confirm('¿Borrar los archivos descargados? Tendrás que volver a descargarlos para jugar sin conexión.')) await wipe(); });
      ov.querySelectorAll('button[data-g]').forEach(b => b.onclick = () => download([b.dataset.g]));
    };
    const l = () => draw(); listeners.add(l); ov._l = l; draw(); refresh(true);
  }
  function close() { if (!ov) return; listeners.delete(ov._l); ov.remove(); ov = null; }
  function toast(text, btn, fn, auto) {
    if (auto) return fn(); addCss(); const d = document.createElement('div'); d.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom) + 16px);z-index:120;background:#1d2026;color:#e8e6df;border:1px solid #c9a24b;border-radius:12px;padding:10px 14px;font:14px system-ui;display:flex;gap:12px;align-items:center;max-width:92vw';
    d.innerHTML = '<span></span><button style="border:0;background:#c9a24b;color:#14161a;border-radius:8px;padding:8px 12px;font:inherit;font-weight:700"></button><button style="border:0;background:none;color:#9aa0ab;font:inherit">Luego</button>'; d.children[0].textContent = text; d.children[1].textContent = btn;
    d.children[1].onclick = () => { d.remove(); fn(); }; d.children[2].onclick = () => d.remove(); document.body.appendChild(d); }
  async function init() {
    if (S.ready || S._init) return; S._init = true; addCss(); await B.init(); if (!S.supported) { S.ready = true; emit(); return; }
    await refresh(true); window.addEventListener('online', () => refresh(true)); window.addEventListener('offline', () => { S.online = false; emit(); });
    if (window.WHDesktop && window.WHDesktop.onEvent) window.WHDesktop.onEvent(ev => { if (ev && ev.t === 'update') { S.update = true; emit(); } if (ev && ev.t === 'progress') { S.prog = ev.prog; S.busy = true; emit(); } if (ev && ev.t === 'synced') { S.busy = false; S.prog = null; refresh(false); } if (ev && ev.t === 'reload-ready') toast('Se ha actualizado el juego (versión ' + ev.version + ').', 'Recargar ahora', () => window.WHDesktop.reload(), /index\.html$|\/$/.test(location.pathname)); });
    const autoCore = async () => { if (!window.WHDesktop && S.update && !S.busy && navigator.onLine) { const g = groupStats('core'); if (g && !g.done) { await download(['core']); toast('El juego se ha actualizado.', 'Recargar ahora', () => location.reload(), /(^|\/)index\.html$|\/$/.test(location.pathname)); } } };
    autoCore(); setInterval(async () => { if (!S.busy && navigator.onLine) { await refresh(true); autoCore(); } }, 10 * 60 * 1000);   // comprueba el repositorio cada 10 min
  }
  window.WHOffline = { init, open, close, chip, state: () => S, download, overall, refresh, _fmt: fmt };
})();
