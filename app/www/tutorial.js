/* Tutorial inicial: pasos con foco sobre elementos reales. WHTut.start(force); se lanza solo la primera vez. */
(function () {
  const KEY = 'wh40k_tut_done';
  const STEPS = [
    { sel: '#ph', t: 'Ronda y fase', d: 'Aquí ves la ronda y la fase actual (Mando, Movimiento, Disparo, Carga, Combate). El motor te guía: solo te pide decidir cuando te toca.' },
    { sel: '#hud .r2, #hud', t: 'Turno, CP y PV', d: 'Quién juega, tus Puntos de Mando (CP) y los Puntos de Victoria (PV) de cada bando. Los PV se explican en la pantalla final.' },
    { sel: '#stage', t: 'El tablero', d: 'Arrastra para mover la cámara y pellizca o usa la rueda para acercar. Toca un punto o una unidad cuando el panel te lo pida. Pulsación larga sobre una unidad: ficha con perfil, armas y alcances.' },
    { sel: '#lyr', t: 'Capas', d: 'Muestra el alcance de 3" de los objetivos, las zonas de despliegue y los anillos de movimiento y disparo de la unidad elegida.' },
    { sel: '#log', t: 'Registro', d: 'Lo que ocurre en cada momento. Cuando el motor hace algo automático te lo anuncia antes con un aviso y un botón OK; las tiradas muestran primero la tabla y luego ruedan los dados.' },
    { sel: '#help', t: 'Ayuda y reglas', d: '«Cómo se juega» resume el flujo y «Reglas (PDF)» abre el reglamento y las FAQ dentro de la app.' },
    { sel: '#mbtn', t: 'Menú y guardado', d: 'La partida se guarda sola; aquí puedes usar ranuras 1–3, exportar o salir. Si cierras la app podrás continuar desde el inicio.' },
    { sel: '#offbtn', t: 'Modo sin conexión', d: 'Descarga todo el juego para jugar sin red. El indicador te dice si ya está completo o si hay una actualización.' },
  ];
  let ov = null, i = 0;
  const q = s => { for (const x of s.split(',')) { const e = document.querySelector(x.trim()); if (e && e.getBoundingClientRect().width) return e; } return null; };
  function show() {
    if (ov) ov.remove(); if (i >= STEPS.length) return end(true); const s = STEPS[i], e = q(s.sel); if (!e) { i++; return show(); }
    try { e.scrollIntoView({ block: 'nearest' }); } catch (_) {} const r = e.getBoundingClientRect(), pad = 6;
    ov = document.createElement('div'); ov.setAttribute('role', 'dialog'); ov.style.cssText = 'position:fixed;inset:0;z-index:200;font:14px/1.4 system-ui;color:#e8e6df';
    const hole = document.createElement('div'); hole.style.cssText = `position:fixed;left:${r.left - pad}px;top:${r.top - pad}px;width:${r.width + 2 * pad}px;height:${r.height + 2 * pad}px;border-radius:10px;box-shadow:0 0 0 9999px #000a;border:2px solid #c9a24b;pointer-events:none`; ov.appendChild(hole);
    const below = r.top + r.height / 2 < innerHeight / 2, card = document.createElement('div');
    card.style.cssText = `position:fixed;left:50%;transform:translateX(-50%);width:min(92vw,420px);background:#1d2026;border:1px solid #c9a24b;border-radius:12px;padding:12px 14px;${below ? `top:${Math.min(innerHeight - 190, r.bottom + 14)}px` : `bottom:${Math.min(innerHeight - 20, innerHeight - r.top + 14)}px`}`;
    card.innerHTML = `<div style="font:700 18px 'Arial Narrow',sans-serif;text-transform:uppercase;color:#c9a24b">${s.t} <small style="color:#9aa0ab;font:12px system-ui">${i + 1}/${STEPS.length}</small></div><div style="margin:6px 0 10px">${s.d}</div><div style="display:flex;gap:8px;justify-content:flex-end"><button data-a="skip" style="padding:9px 12px;border-radius:8px;border:1px solid #2e333c;background:#14161a;color:#e8e6df;font:inherit">Saltar</button><button data-a="next" style="padding:9px 16px;border-radius:8px;border:1px solid #c9a24b;background:#c9a24b;color:#14161a;font:inherit;font-weight:700">${i === STEPS.length - 1 ? 'Empezar' : 'Siguiente'}</button></div>`;
    ov.appendChild(card); document.body.appendChild(ov);
    card.querySelector('[data-a=next]').onclick = () => { i++; show(); }; card.querySelector('[data-a=skip]').onclick = () => end(true);
  }
  function end(done) { if (ov) ov.remove(); ov = null; if (done) try { localStorage.setItem(KEY, '1'); } catch (_) {} }
  window.WHTut = { start(force) { let d = null; try { d = localStorage.getItem(KEY); } catch (_) {} if (d && !force) return false; i = 0; show(); return true; }, reset() { try { localStorage.removeItem(KEY); } catch (_) {} } };
})();
