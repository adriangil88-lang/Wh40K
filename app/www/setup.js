// Preparación de batalla (táctil, pensada para iPhone): escenario/tamaño, constructor de ejércitos con miniaturas y validación Muster Armies.
// WHSetup(db, layouts, {mode:'ai'|'host'|'join'}) -> Promise<{lists:[[{name,count}],[...]], layout, size, dets:[det0,det1]}>
(function (root) {
  const SIZES = { INCURSION: 1000, 'STRIKE FORCE': 2000, ONSLAUGHT: 3000 }, UNIT_LIMIT = { INCURSION: 2, 'STRIKE FORCE': 3, ONSLAUGHT: 4 };
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  const sing = s => s.split(' ').map(w => w.length > 3 ? w.replace(/(es|s)$/, '') : w).join(' ');
  const css = `
.ws{position:fixed;inset:0;z-index:20;background:#14161a;color:#e8e6df;display:flex;flex-direction:column;font:15px/1.35 system-ui,sans-serif}
.ws *{box-sizing:border-box}.ws button,.ws select,.ws input{font:inherit;color:inherit}
.ws-top{padding:calc(env(safe-area-inset-top) + 10px) 14px 0;background:#1d2026;border-bottom:1px solid #2e333c}
.ws-top h2{margin:0 0 8px;font:700 22px "Barlow Condensed","Arial Narrow",sans-serif;letter-spacing:.04em;text-transform:uppercase}
.ws-tabs{display:flex;gap:4px}.ws-tab{flex:1;padding:10px 6px;border:0;border-bottom:3px solid transparent;background:none;color:#9aa0ab}.ws-tab[aria-selected=true]{color:#e8e6df;border-color:#c9a24b}
.ws-body{flex:1;overflow:auto;-webkit-overflow-scrolling:touch;padding:12px 14px 120px}
.ws-card{border:1px solid #2e333c;background:#1d2026;border-radius:10px;padding:12px;margin-bottom:10px}
.ws-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.ws select,.ws input[type=search]{width:100%;padding:11px 10px;border-radius:8px;border:1px solid #2e333c;background:#14161a}
.ws label{display:block;margin:10px 0 4px;color:#9aa0ab;font-size:13px}
.ws-chips{display:flex;gap:6px;overflow-x:auto;padding:2px 0 8px;scrollbar-width:none}.ws-chip{flex:none;padding:8px 12px;border-radius:999px;border:1px solid #2e333c;background:#14161a;white-space:nowrap}
.ws-chip[aria-pressed=true]{background:#c9a24b;color:#14161a;border-color:#c9a24b}
.ws-unit{display:flex;gap:10px;align-items:center;padding:8px;border:1px solid #2e333c;border-radius:10px;background:#1d2026;margin-bottom:8px}
.ws-th{flex:none;width:64px;height:64px;border-radius:8px;background-color:#eee;background-repeat:no-repeat;display:flex;align-items:center;justify-content:center;color:#555;font-weight:700}
.ws-un{flex:1;min-width:0}.ws-un b{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ws-un small{color:#9aa0ab}
.ws-btn{padding:10px 14px;border-radius:8px;border:1px solid #c9a24b;background:#14161a}.ws-btn.pri{background:#c9a24b;color:#14161a;font-weight:700}.ws-btn.sm{padding:6px 10px}
.ws-step{display:inline-flex;align-items:center;gap:6px}.ws-step button{width:32px;height:32px;border-radius:8px;border:1px solid #2e333c;background:#14161a}
.ws-bar{position:absolute;left:0;right:0;bottom:0;background:#1d2026;border-top:1px solid #2e333c;padding:10px 14px calc(env(safe-area-inset-bottom) + 10px)}
.ws-meter{height:8px;border-radius:4px;background:#2e333c;overflow:hidden;margin:6px 0 10px}.ws-meter i{display:block;height:100%;background:#c9a24b}.ws-meter.over i{background:#d9694a}
.ws-err{color:#e8a08a;font-size:13px;margin:6px 0}.ws-ok{color:#8ec58e;font-size:13px}
.ws-list .ws-unit{padding:6px 8px}.ws-x{border:0;background:none;color:#d9694a;font-size:20px;padding:4px 8px}
`;
  root.WHSetup = function (db, layouts, opts) {
    opts = opts || {}; const mode = opts.mode || 'ai', ai = mode === 'ai', joiner = mode === 'join', me = joiner ? 1 : 0;
    return new Promise(async res => {
      const W = root.WH40K || {}, M = W.muster, D = Array.isArray(db) ? db : Object.values(db);
      const facs = [...new Set(D.map(u => (u.faction_keywords || [])[0]).filter(Boolean))].sort((a, b) => a.localeCompare(b));
      const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
      const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
      // miniaturas del catálogo: nombre de ficha -> índice de sprite
      let cat = []; const idx = new Map(), idx2 = new Map();
      try { cat = await (await fetch('data/units.json')).json(); cat.forEach((x, i) => { if (!x.c) return; [x.n, ...(x.a || [])].forEach(n => { const k = norm(n); if (k && !idx.has(k)) idx.set(k, i); const k2 = sing(k); if (k2 && !idx2.has(k2)) idx2.set(k2, i); }); }); } catch (e) { }
      const memo = new Map(), thumbIdx = name => { if (memo.has(name)) return memo.get(name); const k = norm(name); let r = idx.get(k) ?? idx2.get(sing(k)); if (r == null) { for (const [kk, i] of idx2) { if (kk.length > 5 && (kk.includes(sing(k)) || sing(k).includes(kk))) { r = i; break; } } } memo.set(name, r ?? -1); return r ?? -1; };
      const paint = (e, name) => { const i = thumbIdx(name); if (i < 0) { e.textContent = String(name).split(/\s+/).slice(0, 2).map(w => w[0]).join(''); return; } const s = Math.floor(i / 64), j = i % 64; e.style.backgroundImage = `url(thumbs/t${String(s).padStart(3, '0')}.jpg)`; e.style.backgroundSize = '800% 800%'; e.style.backgroundPosition = `${(j % 8) / 7 * 100}% ${Math.floor(j / 8) / 7 * 100}%`; };
      const DL = (W.net && W.net.detachmentList) ? W.net.detachmentList() : [];
      const S = { layout: 'random', size: 'STRIKE FORCE', lists: [[], []], fac: [null, null], det: [null, null], tab: ai ? 'battle' : joiner ? 'army0' : 'battle', q: '' };
      const sheet = n => D.find(u => u.name === n) || {};
      const pts = L => L.reduce((s, x) => s + (sheet(x.name).points || 0), 0);
      const sizeOf = d => { const R = W.roster && W.roster.sizeRange ? W.roster.sizeRange(d) : { min: 1, max: 99 }; return R; };
      const allowed = d => { const R = sizeOf(d); const v = []; (R.sizes || [[R.min, R.max]]).forEach(([a, b]) => { for (let n = a; n <= Math.min(b, a + 30); n++) v.push(n); }); return [...new Set(v)].sort((a, b) => a - b); };
      const factionOf = p => S.fac[p] || facs[0];
      const validate = p => {
        const L = S.lists[p], errs = []; if (!L.length) return { errs: ['Añade al menos una unidad.'], pts: 0 };
        const P = pts(L), cap = SIZES[S.size]; if (P > cap) errs.push(`Suma ${P} pts; el máximo de ${S.size} es ${cap}.`);
        const by = {}; L.forEach(x => { by[x.name] = (by[x.name] || 0) + 1; });
        for (const [n, c] of Object.entries(by)) { const bl = (sheet(n).keywords || []).map(k => String(k).toUpperCase()).includes('BATTLELINE'); const lim = (UNIT_LIMIT[S.size] || 3) * (bl ? 2 : 1); if (c > lim) errs.push(`${n}: ${c} unidades iguales; el límite es ${lim}.`); }
        if (!L.some(x => (sheet(x.name).keywords || []).map(k => String(k).toUpperCase()).includes('CHARACTER'))) errs.push('El ejército necesita al menos un personaje (CHARACTER) como Warlord.');
        if (M && M.validateArmy) { try { M.validateArmy(L.map(x => ({ name: x.name })), S.size, D, { faction: String(factionOf(p)).toUpperCase() }).errors.forEach(e => errs.push(e)); } catch (e) { } }
        return { errs, pts: P };
      };
      const randomArmy = p => {
        const f = factionOf(p), cap = SIZES[S.size], pool = D.filter(u => (u.faction_keywords || [])[0] === f && !u.legends && u.points > 0), best = { L: [], P: 0 };
        for (let t = 0; t < 12; t++) {
          const L = [], cnt = {}; let P = 0; const chars = pool.filter(u => (u.keywords || []).map(k => String(k).toUpperCase()).includes('CHARACTER')); if (!chars.length) break;
          const pick = a => a[Math.floor(Math.random() * a.length)], tryAdd = u => { const bl = (u.keywords || []).map(k => String(k).toUpperCase()).includes('BATTLELINE'), lim = (UNIT_LIMIT[S.size] || 3) * (bl ? 2 : 1); if ((cnt[u.name] || 0) >= lim || P + u.points > cap) return false; cnt[u.name] = (cnt[u.name] || 0) + 1; P += u.points; L.push({ name: u.name, count: allowed(u)[0] || 1 }); return true; };
          tryAdd(pick(chars)); for (let i = 0; i < 80 && P < cap - 40; i++) tryAdd(pick(pool));
          if (P > best.P) { best.L = L; best.P = P; if (!validate_(p, L).length) break; }
        }
        S.lists[p] = best.L;
      };
      const validate_ = (p, L) => { const keep = S.lists[p]; S.lists[p] = L; const r = validate(p).errs; S.lists[p] = keep; return r; };
      const root0 = el('div', 'ws'); document.body.appendChild(root0);
      const top = el('div', 'ws-top'), body = el('div', 'ws-body'), bar = el('div', 'ws-bar'); root0.append(top, body, bar);
      const render = () => {
        top.replaceChildren(); top.appendChild(el('h2', '', 'Preparar batalla'));
        const tabs = el('div', 'ws-tabs'); const T = [];
        if (!joiner) T.push(['battle', 'Batalla']); T.push(['army' + me, ai ? 'Tu ejército' : 'Mi ejército']); if (ai) T.push(['army1', 'Ejército IA']);
        T.forEach(([k, t]) => { const b = el('button', 'ws-tab', t); b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', S.tab === k); b.onclick = () => { S.tab = k; S.q = ''; render(); }; tabs.appendChild(b); }); top.appendChild(tabs);
        body.replaceChildren(); if (S.tab === 'battle') battle(); else army(+S.tab.slice(4));
        footer();
      };
      const battle = () => {
        const c = el('div', 'ws-card'); c.appendChild(el('label', '', 'Tamaño de batalla'));
        const sz = el('select'); Object.keys(SIZES).forEach(k => sz.add(new Option(`${k} · ${SIZES[k]} pts`, k))); sz.value = S.size; sz.onchange = () => { S.size = sz.value; render(); }; c.appendChild(sz);
        c.appendChild(el('label', '', 'Escenario (despliegue y terreno)'));
        const ls = el('select'); ls.add(new Option('Aleatorio', 'random')); layouts.forEach(l => ls.add(new Option(l, l))); ls.value = S.layout; ls.onchange = () => { S.layout = ls.value; }; c.appendChild(ls);
        body.appendChild(c);
        body.appendChild(el('p', 'ws-ok', ai ? 'Tú juegas con las miniaturas rojas; la IA con las azules. Después elige tu ejército y el de la IA (puedes generarlo al azar).' : 'Elige tu ejército en la pestaña siguiente.'));
      };
      const army = p => {
        const f = factionOf(p), L = S.lists[p];
        body.appendChild(el('label', '', 'Facción'));
        const chips = el('div', 'ws-chips'); facs.forEach(x => { const b = el('button', 'ws-chip', x); b.setAttribute('aria-pressed', x === f); b.onclick = () => { if (S.fac[p] !== x) { S.fac[p] = x; S.lists[p] = []; S.det[p] = null; } render(); }; chips.appendChild(b); }); body.appendChild(chips);
        const dets = DL.filter(d => !d.faction || norm(d.faction) === norm(f) || norm(f).includes(norm(d.faction)) || norm(d.faction).includes(norm(f)));
        if (dets.length) { body.appendChild(el('label', '', 'Destacamento')); const ds = el('select'); ds.add(new Option('(sin destacamento)', '')); dets.forEach(d => ds.add(new Option(d.detachment, DL.indexOf(d)))); ds.value = S.det[p] == null ? '' : S.det[p]; ds.onchange = () => { S.det[p] = ds.value === '' ? null : +ds.value; }; body.appendChild(ds); }
        const tools = el('div', 'ws-row'); tools.style.margin = '10px 0'; const rb = el('button', 'ws-btn', '🎲 Ejército al azar'); rb.onclick = () => { randomArmy(p); render(); }; const cb = el('button', 'ws-btn', 'Vaciar'); cb.onclick = () => { S.lists[p] = []; render(); }; tools.append(rb, cb); body.appendChild(tools);
        if (L.length) { body.appendChild(el('label', '', `Lista (${L.length} unidades)`)); const lc = el('div', 'ws-list');
          L.forEach((x, i) => { const d = sheet(x.name), row = el('div', 'ws-unit'), th = el('div', 'ws-th'); paint(th, x.name); const un = el('div', 'ws-un'); un.append(el('b', '', x.name), el('small', '', `${d.points || 0} pts · ${x.count} mod.`));
            const al = allowed(d), step = el('div', 'ws-step'), mn = el('button', '', '−'), pl = el('button', '', '+'); mn.onclick = () => { const k = al.indexOf(x.count); if (k > 0) { x.count = al[k - 1]; render(); } }; pl.onclick = () => { const k = al.indexOf(x.count); if (k < al.length - 1) { x.count = al[k + 1]; render(); } }; if (al.length > 1) step.append(mn, pl);
            const rm = el('button', 'ws-x', '✕'); rm.setAttribute('aria-label', 'Quitar'); rm.onclick = () => { L.splice(i, 1); render(); }; row.append(th, un, step, rm); lc.appendChild(row); }); body.appendChild(lc); }
        body.appendChild(el('label', '', 'Añadir unidades'));
        const q = el('input'); q.type = 'search'; q.placeholder = 'Buscar unidad'; q.value = S.q; body.appendChild(q);
        const box = el('div'); box.style.marginTop = '8px'; body.appendChild(box);
        const list = () => { box.replaceChildren(); const t = norm(q.value); let n = 0;
          D.filter(u => (u.faction_keywords || [])[0] === f && !u.legends && (!t || norm(u.name).includes(t))).sort((a, b) => a.name.localeCompare(b.name)).forEach(u => { if (n++ > 120) return; const row = el('div', 'ws-unit'), th = el('div', 'ws-th'); paint(th, u.name); const un = el('div', 'ws-un'); un.append(el('b', '', u.name), el('small', '', `${u.points} pts`));
            const add = el('button', 'ws-btn sm', 'Añadir'); add.onclick = () => { S.lists[p].push({ name: u.name, count: allowed(u)[0] || 1 }); S.q = q.value; const y = body.scrollTop; render(); body.scrollTop = y; }; row.append(th, un, add); box.appendChild(row); });
          if (!n) box.appendChild(el('p', 'ws-err', 'Ninguna unidad coincide.')); };
        q.oninput = () => { S.q = q.value; list(); }; list();
      };
      const footer = () => {
        bar.replaceChildren(); const mine = joiner ? 1 : 0, ps = ai ? [0, 1] : [mine];
        const cap = SIZES[S.size], cur = S.tab.startsWith('army') ? +S.tab.slice(4) : ps[0], v = validate(cur), over = v.pts > cap;
        const info = el('div', 'ws-row'); info.style.justifyContent = 'space-between'; info.append(el('span', '', `${S.tab.startsWith('army') ? (cur === 1 && ai ? 'IA' : 'Mi ejército') : 'Ejército'}: ${v.pts} / ${cap} pts`), el('span', v.errs.length ? 'ws-err' : 'ws-ok', v.errs.length ? `${v.errs.length} aviso(s)` : 'válido')); bar.appendChild(info);
        const m = el('div', 'ws-meter' + (over ? ' over' : '')), i = document.createElement('i'); i.style.width = Math.min(100, v.pts / cap * 100) + '%'; m.appendChild(i); bar.appendChild(m);
        if (v.errs.length && S.tab.startsWith('army')) { const e = el('div', 'ws-err', v.errs.slice(0, 3).join(' · ')); bar.appendChild(e); }
        const go = el('button', 'ws-btn pri', 'Empezar batalla'); go.style.width = '100%'; go.disabled = !ps.every(p => S.lists[p].length);
        go.onclick = () => {
          const errs = []; ps.forEach(p => validate(p).errs.forEach(e => errs.push((ai ? (p ? 'IA: ' : 'Tú: ') : '') + e)));
          if (errs.length && !confirm('Avisos de composición:\n\n' + errs.join('\n') + '\n\n¿Empezar de todos modos?')) return;
          const lay = S.layout === 'random' ? layouts[Math.floor(Math.random() * layouts.length)] : S.layout;
          root0.remove(); st.remove();
          res({ lists: S.lists.map(l => l.map(x => ({ name: x.name, count: x.count }))), layout: lay, size: S.size, dets: [0, 1].map(p => S.det[p] == null ? null : DL[S.det[p]]) });
        };
        bar.appendChild(go);
      };
      if (ai) { S.fac[1] = facs[Math.floor(Math.random() * facs.length)]; randomArmy(1); }
      render();
    });
  };
})(window);
