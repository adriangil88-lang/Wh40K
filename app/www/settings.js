/* Ajustes (localStorage 'wh40k_settings'), accesibilidad, sonido y vibración sintetizados (sin archivos), y bandeja de dados.
   window.WHSet = { get(k), set(k,v), open() }   window.WHFx.play(name)   window.WHDice.push(traceEvent) */
(function () {
  const KEY = 'wh40k_settings', DEF = { sound: true, vol: 0.6, haptic: true, textScale: 1, contrast: false, reduceMotion: false, dice: true, aiLevel: 'veterano' };
  let cfg = { ...DEF }; try { Object.assign(cfg, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch (e) {} };
  const css = `:root{--ts:1}[role=dialog],#hud,#log,#wo-ov .box,#set-ov .box,.tools{zoom:var(--ts)}
html.hc{--muted:#cfd4de;--line:#7d8699;--text:#fff;--accent:#ffd36b}html.hc [role=dialog]{border-top-color:#ffd36b!important}html.hc button{border-color:#ffd36b!important}
html.rm *{animation:none!important;transition:none!important}
#set-ov{position:fixed;inset:0;z-index:101;background:#000a;display:flex;align-items:flex-end;justify-content:center}#set-ov .box{background:#1d2026;color:#e8e6df;border:1px solid #2e333c;border-radius:14px 14px 0 0;width:100%;max-width:560px;max-height:90vh;overflow:auto;padding:16px 16px calc(env(safe-area-inset-bottom) + 16px);font:14px/1.35 system-ui,sans-serif}
#set-ov h2{margin:0 0 8px;font:700 22px "Barlow Condensed","Arial Narrow",sans-serif;letter-spacing:.04em;text-transform:uppercase}#set-ov .r{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 0;border-bottom:1px solid #2e333c}#set-ov .r small{display:block;color:#9aa0ab}
#set-ov select,#set-ov input[type=range]{font:inherit;background:#14161a;color:#e8e6df;border:1px solid #2e333c;border-radius:8px;padding:8px}#set-ov input[type=checkbox]{width:22px;height:22px}#set-ov button{width:100%;margin-top:12px;padding:12px;border-radius:9px;border:1px solid #c9a24b;background:#c9a24b;color:#14161a;font:inherit;font-weight:700}
#dice-strip{position:absolute;left:8px;right:8px;top:8px;display:flex;flex-wrap:wrap;gap:4px;pointer-events:none;z-index:3}#dice-strip span{padding:2px 8px;border-radius:7px;background:#000b;border:1px solid #444;font:700 13px system-ui;color:#e8e6df;animation:dpop .25s}#dice-strip span.ok{border-color:#6fd48b;color:#6fd48b}#dice-strip span.no{border-color:#ff7b6b;color:#ff7b6b}#dice-strip span.cr{border-color:#ffd36b;color:#ffd36b}@keyframes dpop{from{transform:scale(1.6);opacity:0}to{transform:scale(1);opacity:1}}`;
  const apply = () => { if (!document.getElementById('set-css')) { const s = document.createElement('style'); s.id = 'set-css'; s.textContent = css; document.head.appendChild(s); } const r = document.documentElement; r.style.setProperty('--ts', cfg.textScale); r.classList.toggle('hc', !!cfg.contrast); r.classList.toggle('rm', !!cfg.reduceMotion); };
  // ----- sonido (WebAudio sintetizado) y vibración -----
  let ac = null; const ctx = () => { if (!cfg.sound) return null; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); return ac; } catch (e) { return null; } };
  const tone = (a, f0, f1, d, type = 'sine', g = 0.3, t0 = 0) => { const t = a.currentTime + t0, o = a.createOscillator(), v = a.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + d); v.gain.setValueAtTime(g * cfg.vol, t); v.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(v).connect(a.destination); o.start(t); o.stop(t + d + 0.02); };
  const noise = (a, d, f, g = 0.3, t0 = 0, q = 1) => { const n = Math.floor(a.sampleRate * d), b = a.createBuffer(1, n, a.sampleRate), x = b.getChannelData(0); for (let i = 0; i < n; i++) x[i] = Math.random() * 2 - 1; const s = a.createBufferSource(); s.buffer = b; const bp = a.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = q; const v = a.createGain(), t = a.currentTime + t0; v.gain.setValueAtTime(g * cfg.vol, t); v.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(bp).connect(v).connect(a.destination); s.start(t); };
  const SND = { click: a => tone(a, 900, 600, 0.04, 'square', 0.08), ok: a => { tone(a, 520, 0, 0.09, 'triangle', 0.18); tone(a, 780, 0, 0.12, 'triangle', 0.18, 0.08); }, dice: a => { for (let i = 0; i < 6; i++) noise(a, 0.05, 1400 + Math.random() * 2200, 0.35, i * 0.055 + Math.random() * 0.02, 3); }, hit: a => { tone(a, 160, 60, 0.16, 'sine', 0.5); noise(a, 0.06, 900, 0.2); }, kill: a => { tone(a, 110, 38, 0.38, 'sine', 0.6); noise(a, 0.22, 400, 0.3, 0.02); }, turn: a => { tone(a, 392, 0, 0.18, 'triangle', 0.25); tone(a, 523, 0, 0.18, 'triangle', 0.25, 0.14); tone(a, 659, 0, 0.3, 'triangle', 0.25, 0.28); }, win: a => { [523, 659, 784, 1046].forEach((f, i) => tone(a, f, 0, 0.3, 'triangle', 0.3, i * 0.16)); }, lose: a => { [392, 330, 262].forEach((f, i) => tone(a, f, 0, 0.4, 'sawtooth', 0.15, i * 0.22)); } };
  const HAP = { click: 8, ok: 12, hit: 18, kill: [30, 40, 60], turn: [20, 30, 20], win: [40, 60, 40, 60, 80], lose: [90, 60, 90], dice: [8, 20, 8, 20, 8] };
  const play = n => { if (cfg.haptic && HAP[n]) { try { const H = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Haptics; if (H) H.vibrate ? H.vibrate({ duration: Array.isArray(HAP[n]) ? HAP[n][0] : HAP[n] }) : H.impact && H.impact({ style: 'MEDIUM' }); else if (navigator.vibrate) navigator.vibrate(HAP[n]); } catch (e) {} } const a = ctx(); if (a && SND[n]) { try { SND[n](a); } catch (e) {} } };
  // ----- bandeja de dados: tiradas del último ataque (usa g.atkTrace del motor) -----
  let strip = null, tm = null; const stage = () => document.getElementById('stage');
  const chip = (t, cls) => { if (!cfg.dice) return; const st = stage(); if (!st) return; if (!strip || !strip.isConnected) { strip = document.createElement('div'); strip.id = 'dice-strip'; st.appendChild(strip); }
    const s = document.createElement('span'); s.className = cls; s.textContent = t; strip.appendChild(s); while (strip.children.length > 18) strip.firstChild.remove(); clearTimeout(tm); tm = setTimeout(() => { if (strip) strip.innerHTML = ''; }, 3500); };
  let lastSnd = 0;
  const push = e => {
    if (!e || !cfg.dice && !cfg.sound) return; const now = Date.now(), snd = n => { if (now - lastSnd > 120) { lastSnd = now; play(n); } };
    if (e.t === 'hit') { chip('Impacto ' + e.roll, e.res === 'crit' ? 'cr' : e.res === 'fail' ? 'no' : 'ok'); snd('dice'); }
    else if (e.t === 'wound') { chip('Herir ' + e.roll, e.res === 'crit' ? 'cr' : e.res === 'fail' ? 'no' : 'ok'); }
    else if (e.t === 'save') { chip('Salvación ' + e.roll, e.saved ? 'ok' : 'no'); if (!e.saved) snd('hit'); }
    else if (e.t === 'fnp') { chip('FNP ' + (e.rolls || []).join(','), e.lost ? 'no' : 'ok'); }
    else if (e.t === 'hazard') { chip('Peligro ' + (e.rolls || []).join(','), e.fails ? 'no' : 'ok'); }
  };
  // ----- panel -----
  function open() {
    if (document.getElementById('set-ov')) return; apply(); const ov = document.createElement('div'); ov.id = 'set-ov'; document.body.appendChild(ov); ov.onclick = e => { if (e.target === ov) ov.remove(); };
    const row = (t, sub, ctl) => `<div class="r"><div>${t}<small>${sub || ''}</small></div>${ctl}</div>`, chk = k => `<input type="checkbox" data-k="${k}" ${cfg[k] ? 'checked' : ''}>`;
    ov.innerHTML = `<div class="box"><h2>Ajustes</h2>
${row('Nivel de la IA', 'Recluta: comete errores y no aprende de esa partida · Veterano: normal · Implacable: sin exploración', `<select data-k="aiLevel"><option value="recluta">Recluta</option><option value="veterano">Veterano</option><option value="implacable">Implacable</option></select>`)}
${row('Sonido', 'Efectos sintetizados (dados, impactos, turno)', chk('sound'))}${row('Volumen', '', `<input type="range" data-k="vol" min="0.1" max="1" step="0.05" value="${cfg.vol}">`)}
${row('Vibración', 'Android/Capacitor; Safari en iPhone no la permite', chk('haptic'))}
${row('Bandeja de dados', 'Muestra las tiradas de impactar, herir y salvar', chk('dice'))}
${row('Tamaño del texto', 'Avisos, menús y panel superior', `<select data-k="textScale"><option value="0.9">Pequeño</option><option value="1">Normal</option><option value="1.2">Grande</option><option value="1.4">Muy grande</option></select>`)}
${row('Alto contraste', 'Bordes y texto más marcados', chk('contrast'))}${row('Reducir animaciones', '', chk('reduceMotion'))}
<button id="set-x">Cerrar</button></div>`;
    ov.querySelectorAll('[data-k]').forEach(el => { const k = el.dataset.k; if (el.tagName === 'SELECT') el.value = String(cfg[k]); el.onchange = el.oninput = () => { cfg[k] = el.type === 'checkbox' ? el.checked : el.type === 'range' ? +el.value : (k === 'textScale' ? +el.value : el.value); save(); apply(); if (k === 'sound' && cfg.sound) play('ok'); if (k === 'vol') play('ok'); }; });
    ov.querySelector('#set-x').onclick = () => ov.remove();
  }
  apply(); window.addEventListener('DOMContentLoaded', apply);
  window.WHSet = { get: k => cfg[k], set: (k, v) => { cfg[k] = v; save(); apply(); }, open }; window.WHFx = { play }; window.WHDice = { push, chip };
})();
