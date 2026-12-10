// Popups de decisión del jugador (descriptor de engine/asks.js describe()) y avisos del motor con botón OK. Sin dependencias.
(function (root) {
  function modal(build) {
    return new Promise((res, rej) => {
      const bg = document.createElement('div'); bg.style.cssText = 'position:fixed;inset:0;background:#0007;display:flex;align-items:flex-end;justify-content:center;z-index:99;padding:0';
      const box = document.createElement('div'); box.setAttribute('role', 'dialog'); box.style.cssText = 'background:#1d2026;color:#e8e6df;border-top:2px solid #c9a24b;border-radius:14px 14px 0 0;max-width:560px;width:100%;max-height:58vh;overflow:auto;padding:16px 16px calc(env(safe-area-inset-bottom) + 16px);font:16px system-ui;box-shadow:0 -8px 30px #0008';
      bg.appendChild(box); document.body.appendChild(bg);
      const done = v => { bg.remove(); res(v); }, cancel = e => { bg.remove(); rej(e); }; build(box, done, cancel);
    });
  }
  const btn = (t, f) => { const b = document.createElement('button'); b.textContent = t; b.style.cssText = 'margin:4px 6px 4px 0;padding:10px 14px;font:inherit;border-radius:6px;border:1px solid #c9a24b;background:#14161a;color:#e8e6df'; b.onclick = () => { if (root.WHFx) root.WHFx.play('click'); f(); }; return b; };
  const title = (box, t) => { const h = document.createElement('p'); h.textContent = t; h.style.margin = '0 0 12px'; h.style.whiteSpace = 'pre-line'; box.appendChild(h); };
  // Aviso de acción automática del motor: texto + OK
  const notify = msg => modal((box, done) => { title(box, msg); box.appendChild(btn('OK', () => done(true))); });
  // Decisión: d = asks.describe(kind,payload) -> valor para el motor (sí/no, opción, lista o null)
  const undoBtn = cancel => { if (!root.WHUndo || !root.WHUndo.can()) return null; const b = btn('↶ Deshacer…', () => cancel(root.WHUndo.REQ)); b.style.borderColor = '#9aa0ab'; b.style.color = '#9aa0ab'; return b; };
  const decide = d => modal((box, done, cancel) => {
    title(box, d.title); const ub = d.noUndo ? null : undoBtn(cancel); if (ub) { ub.style.float = 'right'; box.appendChild(ub); }
    if (d.type === 'yesno') { box.appendChild(btn('Sí', () => done(true))); box.appendChild(btn('No', () => done(false))); return; }
    if (d.type === 'one') { d.options.forEach(o => box.appendChild(btn(o.label, () => done(o.value)))); if (d.optional) box.appendChild(btn('Ninguna', () => done(null))); return; }
    const sel = new Set(); const need = d.count || d.max || null;
    d.options.forEach(o => { const b = btn(o.label, () => { sel.has(o) ? (sel.delete(o), b.style.background = '#14161a') : (sel.add(o), b.style.background = '#4a3d1a'); }); box.appendChild(b); });
    box.appendChild(document.createElement('br'));
    box.appendChild(btn('Elegir', () => { if (need && !d.optional && sel.size !== Math.min(need, d.options.length) && !d.max) return; done([...sel].map(o => o.value)); }));
  });
  root.WHPopups = { notify, decide, undoBtn };
})(window);
