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
.ws-gal{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px;margin:10px 0 4px}.ws-map{padding:4px;border:2px solid #2e333c;border-radius:8px;background:#14161a;text-align:center;font-size:12px;color:#9aa0ab}.ws-map img{width:100%;display:block;border-radius:5px;aspect-ratio:375/272;object-fit:cover}.ws-map[aria-pressed=true]{border-color:#c9a24b;color:#e8e6df}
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
      const SMCH = ['Space Wolves', 'Black Templars', 'Blood Angels', 'Dark Angels', 'Deathwatch', 'Ultramarines', 'Imperial Fists', 'Iron Hands', 'Raven Guard', 'Salamanders', 'White Scars'], IMPERIUM = new Set(['Adeptus Astartes', ...SMCH, 'Astra Militarum', 'Adepta Sororitas', 'Adeptus Custodes', 'Adeptus Mechanicus', 'Grey Knights', 'Agents Of The Imperium', 'Imperial Knights']), CHAOS = new Set(['Heretic Astartes', 'Death Guard', 'Thousand Sons', 'World Eaters', "Emperor's Children", 'Chaos Knights', 'Legiones Daemonica']);
      // Facción de ejército de una ficha: los modelos de capítulo (['Adeptus Astartes','Space Wolves']) pertenecen al capítulo; el resto, a su primera palabra clave de facción
      const ARMY_ALIAS = { 'Aeldari': 'Asuryani', 'Anathema Psykana': 'Adeptus Custodes', 'Blood Legions': 'Legiones Daemonica', 'Plague Legions': 'Legiones Daemonica', 'Scintillating Legions': 'Legiones Daemonica', 'Legions Of Excess': 'Legiones Daemonica' };   // Firestorm (solo «Aeldari») es Asuryani; las Hermanas del Silencio forman parte de Adeptus Custodes (sus destacamentos las citan); las huestes de los dioses son Legiones Daemonica
      const armyOf = u => { const fk = u.faction_keywords || []; const a = fk[0] === 'Adeptus Astartes' && fk[1] ? fk[1] : fk[0]; return ARMY_ALIAS[a] || a; };
      const NOARMY = new Set(['YNNARI', 'HARLEQUINS', 'Unaligned Forces', 'Adeptus Titanicus', 'Titanicus Traitoris', undefined]);   // Titanicus: sin destacamentos 11e   // Muster Armies: no pueden ser la Facción del Ejército
      const facs = [...new Set(D.map(armyOf).filter(f => !NOARMY.has(f)))].sort((a, b) => a.localeCompare(b));
      // Unidades que puede llevar un ejército de la facción F: las suyas + (capítulo) los SM genéricos + (Asuryani) Harlequins; con aliados: Agents/Imperial Knights (Imperium) o Daemons/Chaos Knights (Caos)
      const poolOf = (F, allies) => D.filter(u => { if (u.legends) return false; const fk = u.faction_keywords || [], a = armyOf(u); if (a === F) return true;
        if (SMCH.includes(F) && fk.length === 1 && fk[0] === 'Adeptus Astartes') return true; if (F === 'Asuryani' && fk[0] === 'HARLEQUINS') return true;
        if (allies) { if (IMPERIUM.has(F) && ['Agents Of The Imperium', 'Imperial Knights'].includes(a) && !IMPERIUM_SELF(F, a)) return true; if (CHAOS.has(F) && ['Legiones Daemonica', 'Chaos Knights'].includes(a) && !IMPERIUM_SELF(F, a)) return true; } return false; });
      const IMPERIUM_SELF = (F, a) => F === a;
      const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
      const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
      // miniaturas del catálogo: nombre de ficha -> índice de sprite
      let cat = []; const idx = new Map(), idx2 = new Map();
      try { cat = await (await fetch('data/units.json')).json(); cat.forEach((x, i) => { if (!x.c) return; [x.n, ...(x.a || [])].forEach(n => { const k = norm(n); if (k && !idx.has(k)) idx.set(k, i); const k2 = sing(k); if (k2 && !idx2.has(k2)) idx2.set(k2, i); }); }); } catch (e) { }
      const AL = new Map(); try { const al = await (await fetch('data/unit_alias.json')).json(); for (const [k, v] of Object.entries(al)) AL.set(norm(k), v.i); } catch (e) { }
      const memo = new Map(), thumbIdx = name => { if (memo.has(name)) return memo.get(name); const k = norm(name); let r = AL.get(k) ?? idx.get(k) ?? idx2.get(sing(k)); if (r == null) { for (const [kk, i] of idx2) { if (kk.length > 5 && (kk.includes(sing(k)) || sing(k).includes(kk))) { r = i; break; } } } memo.set(name, r ?? -1); return r ?? -1; };
      window.WHThumbIdx = thumbIdx;
      const paint = (e, name) => { const i = thumbIdx(name); if (i < 0 || i >= 8300) {  /* 8300+: modelos añadidos después de generar las miniaturas */ e.textContent = String(name).split(/\s+/).slice(0, 2).map(w => w[0]).join(''); return; } const s = Math.floor(i / 64), j = i % 64; e.style.backgroundImage = `url(thumbs/t${String(s).padStart(3, '0')}.jpg)`; e.style.backgroundSize = '800% 800%'; e.style.backgroundPosition = `${(j % 8) / 7 * 100}% ${Math.floor(j / 8) / 7 * 100}%`; };
      const DL = (W.net && W.net.detachmentList) ? W.net.detachmentList('10e') : [];
      const K11 = new Set(((W.net && W.net.detachmentList) ? W.net.detachmentList('11e') : []).map(d => d.faction + '|' + d.detachment));   // 11e: solo destacamentos vigentes (MFM v1.7)
      let META = []; try { META = await (await fetch('data/detachment_meta.json')).json(); } catch (e) { }
      let DPC = {}; try { DPC = await (await fetch('data/detachment_dp.json')).json(); } catch (e) { }
      const nk = x => String(x || '').toLowerCase().replace(/[‘’`´']/g, '').replace(/[^a-z0-9]+/g, ' ').trim(), DPN = {}; Object.keys(DPC).forEach(k => { DPN[nk(k)] = DPC[k]; });   // las claves del archivo de DP pueden no llevar apóstrofo
      const dpOf = d => DPN[nk(d.detachment)] ?? 2;
      const metaOf = d => META.find(m => m.detachment === d.detachment && (m.faction || '') === (d.faction || '')) || META.find(m => m.detachment === d.detachment);
      const detsFor = F => DL.filter(d => { if (S.edition !== '10e' && !K11.has(d.faction + '|' + d.detachment)) return false; const m = metaOf(d); return m ? m.chips.includes(F) && (!Object.keys(DPC).length || DPN[nk(d.detachment)] != null) : false; });
      const S = { layout: 'random', size: 'STRIKE FORCE', edition: '11e', lists: [[], []], fac: [null, null], det: [null, null], allies: [false, false], tab: ai ? 'battle' : joiner ? 'army0' : 'battle', q: '' };
      const sheet = n => D.find(u => u.name === n) || {};
      const UC = (d, c, n) => (W.roster && W.roster.unitCost) ? W.roster.unitCost(d, c, n) : (d.points || 0);
      const pts = L => { const k = {}; return L.reduce((s, x) => { k[x.name] = (k[x.name] || 0) + 1; return s + UC(sheet(x.name), x.count, k[x.name]); }, 0); };
      const sizeOf = d => { const R = W.roster && W.roster.sizeRange ? W.roster.sizeRange(d) : { min: 1, max: 99 }; return R; };
      const allowed = d => { const R = sizeOf(d); const v = []; (R.sizes || [[R.min, R.max]]).forEach(([a, b]) => { for (let n = a; n <= Math.min(b, a + 30); n++) v.push(n); }); return [...new Set(v)].sort((a, b) => a - b); };
      const factionOf = p => S.fac[p] || facs[0];
      const kwOf = n => (sheet(n).keywords || []).map(k => String(k).toUpperCase());
      const limitOf = n => (UNIT_LIMIT[S.size] || 3) * ((kwOf(n).includes('BATTLELINE') || kwOf(n).includes('DEDICATED TRANSPORT')) ? 2 : 1);
      const DPB = () => (M && M.BATTLE_SIZES && M.BATTLE_SIZES[S.size] ? M.BATTLE_SIZES[S.size].dp : 2);
      const dpSum = p => (S.det[p] || []).reduce((t, i) => t + dpOf(DL[i]), 0);
      const detAll = p => (S.det[p] || []).map(i => DL[i]);
      const detOf = p => detAll(p)[0] || null;
      const ensureDet = p => { const f = factionOf(p), ok = detsFor(f); S.det[p] = (Array.isArray(S.det[p]) ? S.det[p] : []).filter(i => ok.includes(DL[i])); if (!S.det[p].length && ok.length) S.det[p] = [DL.indexOf(ok[Math.floor(Math.random() * ok.length)])]; };
      let TG = {}; fetch('data/detachment_tags.json').then(r => r.json()).then(j => { TG = j; }).catch(() => {});
      const tgn = x => String(x).replace(/’/g, "'").toLowerCase(); let TGN = null; const tagOf = d => { if (!TGN || TGN.src !== TG) { TGN = { src: TG }; for (const k in TG) TGN[tgn(k)] = TG[k]; } return TGN[tgn(d)] || null; };
      const randomDets = p => { const ok = detsFor(factionOf(p)); if (!ok.length) { S.det[p] = []; return; } const first = ok[Math.floor(Math.random() * ok.length)]; S.det[p] = [DL.indexOf(first)]; let left = DPB() - dpOf(first); const pool = ok.filter(d => d !== first && dpOf(d) <= left && !(tagOf(d) && tagOf(d) === tagOf(first))).sort(() => Math.random() - .5); for (const d of pool) { if (dpOf(d) <= left && !S.det[p].some(i => tagOf(DL[i]) && tagOf(DL[i]) === tagOf(d)) && Math.random() < .6) { S.det[p].push(DL.indexOf(d)); left -= dpOf(d); } } };
      const armyFaction = p => SMCH.includes(factionOf(p)) ? 'ADEPTUS ASTARTES' : String(factionOf(p)).toUpperCase();   // los capítulos son ejércitos ADEPTUS ASTARTES
      const poolFor = p => poolOf(factionOf(p), S.allies[p]);
      const validate = p => {
        const L = S.lists[p], errs = []; if (!L.length) return { errs: ['Añade al menos una unidad.'], pts: 0 };
        const P = pts(L), cap = SIZES[S.size]; if (P > cap) errs.push(`Suma ${P} pts; el máximo de ${S.size} es ${cap}.`);
        if (!detOf(p)) errs.push('Elige un destacamento.'); else { { const seen = {}; for (const d of detAll(p)) { const t = tagOf(d); if (!t) continue; if (seen[t]) errs.push(`${d} y ${seen[t]} comparten la etiqueta ${t}: no se pueden llevar juntos.`); else seen[t] = d; } } const tot = dpSum(p), dpb = DPB(); if (tot > dpb && detAll(p).length > 1) errs.push(`Destacamentos: ${tot} DP; el máximo de ${S.size} es ${dpb} DP (solo puedes superar el máximo con un único destacamento).`); }
        const by = {}; L.forEach(x => { by[x.name] = (by[x.name] || 0) + 1; });
        for (const [n, c] of Object.entries(by)) { const lim = limitOf(n); if (c > lim) errs.push(`${n}: ${c} unidades iguales; el límite es ${lim}.`); if (kwOf(n).includes('EPIC HERO') && c > 1) errs.push(`${n}: es un EPIC HERO y solo puede incluirse una vez.`); }
        const pool = new Set(poolFor(p).map(u => u.name)); L.forEach(x => { if (!pool.has(x.name)) errs.push(`${x.name} no pertenece a ${factionOf(p)}.`); });
        if (!L.some(x => kwOf(x.name).includes('CHARACTER'))) errs.push('El ejército necesita al menos un personaje (CHARACTER) como Warlord.');
        if (M && M.validateDetachmentReq && detOf(p)) { const ro = L.map(x => ({ name: x.name, warlord: !!x.warlord })); if (!ro.some(x => x.warlord)) { const c = ro.find(x => kwOf(x.name).includes('CHARACTER')); if (c) c.warlord = true; } detAll(p).forEach(dd => M.validateDetachmentReq(dd, ro).errors.forEach(e => errs.push(e))); }
        if (M && M.validateArmy) { try { M.validateArmy(L.map(x => ({ name: x.name })), S.size, D, { faction: armyFaction(p) }).errors.forEach(e => errs.push(e)); } catch (e) { } }
        return { errs: [...new Set(errs)], pts: P };
      };
      const validate_ = (p, L) => { const keep = S.lists[p]; S.lists[p] = L; const r = validate(p).errs; S.lists[p] = keep; return r; };
      // Ejército al azar: solo fichas de la facción del destacamento elegido, respetando límites de unidad, EPIC HERO único, tope de puntos y Muster Armies; se reintenta hasta que la validación no da avisos
      const randomArmy = p => {
        randomDets(p); const cap = SIZES[S.size], pool = poolOf(factionOf(p), false).filter(u => u.points > 0 && u.points <= cap), pick = a => a[Math.floor(Math.random() * a.length)];
        const chars = pool.filter(u => (u.keywords || []).map(k => String(k).toUpperCase()).includes('CHARACTER')); let best = { L: [], P: 0, bad: 1e9 };
        if (!chars.length) { S.lists[p] = []; return; }
        for (let t = 0; t < 60; t++) {
          const L = [], cnt = {}; let P = 0;
          const tryAdd = u => { const lim = (UNIT_LIMIT[S.size] || 3) * (((u.keywords || []).map(k => String(k).toUpperCase()).some(k => k === 'BATTLELINE' || k === 'DEDICATED TRANSPORT')) ? 2 : 1), epic = (u.keywords || []).map(k => String(k).toUpperCase()).includes('EPIC HERO');
            if ((cnt[u.name] || 0) >= (epic ? 1 : lim) || P + u.points > cap) return false; cnt[u.name] = (cnt[u.name] || 0) + 1; P += u.points; L.push({ name: u.name, count: allowed(u)[0] || 1 }); return true; };
          const req = (() => { const m = /You must include \[([^\]]+)\] and\/or \[([^\]]+)\]/i.exec(JSON.stringify(detAll(p))); return m ? pool.filter(u => [m[1], m[2]].map(x => x.toUpperCase()).includes(u.name.toUpperCase())) : []; })();
          if (req.length) { const r = pick(req); tryAdd(r); L[0].warlord = true; } else tryAdd(pick(chars)); for (let i = 0; i < 160 && P < cap - 30; i++) tryAdd(pick(pool));
          const bad = validate_(p, L).length; if (bad < best.bad || (bad === best.bad && P > best.P)) best = { L, P, bad }; if (!bad && P >= cap * 0.9) break;
        }
        S.lists[p] = best.L;
      };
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
        { const lb = el('label'); lb.textContent = 'Reglas de destacamentos (edición)'; c.appendChild(lb); const ed = el('select'); ed.add(new Option('11.ª edición (Codex 11e; lo que aún no existe en 11e usa la 10e)', '11e')); ed.add(new Option('10.ª edición', '10e')); ed.value = S.edition; ed.onchange = () => { S.edition = ed.value; render(); }; c.appendChild(ed); }
        c.appendChild(el('label', '', 'Escenario (despliegue y terreno)'));
        const ls = el('select'); ls.add(new Option('Aleatorio', 'random')); layouts.forEach(l => ls.add(new Option(l, l))); ls.value = S.layout; const mapSrc = l => 'maps/' + (S.theme ? S.theme + '/' : '') + l + '.webp'; const gal = el('div', 'ws-gal'); const mark = () => gal.querySelectorAll('.ws-map').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === S.layout)); ls.onchange = () => { S.layout = ls.value; mark(); }; c.appendChild(ls);
        layouts.forEach(l => { const b = el('button', 'ws-map'); b.dataset.k = l; b.type = 'button'; const im = new Image(); im.dataset.l = l; im.src = mapSrc(l); im.loading = 'lazy'; im.alt = l; b.appendChild(im); b.appendChild(el('span', '', l)); b.onclick = () => { S.layout = l; ls.value = l; mark(); }; gal.appendChild(b); }); mark(); c.appendChild(gal);
        c.appendChild(el('label', '', 'Temática de la escenografía LCT (las 45 disposiciones, con sus reglas de terreno)'));
        const th = el('select'); [['', 'T5S2 (por defecto, el del guardado del mod)'], ['bttf', 'Battlemaster · BTTF'], ['bttf_ruins', 'Battlemaster · BTTF Ruins'], ['armageddon', 'Battlemaster · Armageddon Ruins'], ['imperia', 'Battlemaster · Imperia (Fancy)'], ['gms', 'Battlemaster · GMS'], ['ice', 'LCT · Ice Colony'], ['mars', 'LCT · Mars Base']].forEach(([v, n]) => th.add(new Option(n, v))); th.value = S.theme || ''; th.onchange = () => { S.theme = th.value || null; document.querySelectorAll('.ws-map img').forEach(im => { im.src = mapSrc(im.dataset.l); }); }; c.appendChild(th);
        c.appendChild(el('label', '', 'Escenografía de campaña (listado aparte)'));
        const sn = el('select'); [['', 'Estándar LCT (con reglas de terreno)'], ['imperial_factory', 'Crusade · Imperial Factory (3D completo, sin reglas de terreno aún)'], ['hive_walls', 'Crusade · Hive City Walls (3D completo, sin reglas de terreno aún)']].forEach(([v, n]) => sn.add(new Option(n, v))); sn.value = S.scenery || ''; sn.onchange = () => { S.scenery = sn.value || null; }; c.appendChild(sn);
        body.appendChild(c);
        body.appendChild(el('p', 'ws-ok', ai ? 'Tú juegas con las miniaturas rojas; la IA con las azules. Después elige tu ejército y el de la IA (puedes generarlo al azar).' : 'Elige tu ejército en la pestaña siguiente.'));
      };
      const army = p => {
        const f = factionOf(p), L = S.lists[p];
        body.appendChild(el('label', '', 'Facción'));
        const chips = el('div', 'ws-chips'); facs.forEach(x => { const b = el('button', 'ws-chip', x); b.setAttribute('aria-pressed', x === f); b.onclick = () => { if (S.fac[p] !== x) { S.fac[p] = x; S.lists[p] = []; S.det[p] = null; S.allies[p] = false; } render(); }; chips.appendChild(b); }); body.appendChild(chips);
        ensureDet(p); const dets = detsFor(f);
        body.appendChild(el('label', '', `Destacamentos para ${f}: ${dpSum(p)} / ${DPB()} DP`));
        const dl = el('div'); dl.style.cssText = 'display:flex;flex-direction:column;gap:6px;max-height:240px;overflow:auto';
        dets.slice().sort((x, y) => dpOf(y) - dpOf(x) || x.detachment.localeCompare(y.detachment)).forEach(d => { const i = DL.indexOf(d), on = S.det[p].includes(i), r = el('label'); r.style.cssText = 'display:flex;gap:8px;align-items:center;color:#e8e6df'; const ck = document.createElement('input'); ck.type = 'checkbox'; ck.checked = on;
          ck.onchange = () => { const cur = S.det[p].filter(j => j !== i); if (ck.checked) cur.push(i); if (cur.length) S.det[p] = cur; render(); }; r.append(ck, document.createTextNode(`${d.detachment} — ${dpOf(d)} DP`)); dl.appendChild(r); }); body.appendChild(dl);
        if (IMPERIUM.has(f) || CHAOS.has(f)) { const ar = el('label', ''); ar.style.cssText = 'display:flex;gap:8px;align-items:center;color:#e8e6df'; const ck = document.createElement('input'); ck.type = 'checkbox'; ck.checked = S.allies[p]; ck.onchange = () => { S.allies[p] = ck.checked; render(); }; ar.append(ck, document.createTextNode(IMPERIUM.has(f) ? 'Incluir aliados (Imperial Agents, Imperial Knights)' : 'Incluir aliados (Legiones Daemonica, Chaos Knights)')); body.appendChild(ar); }
        const tools = el('div', 'ws-row'); tools.style.margin = '10px 0'; const rb = el('button', 'ws-btn', '🎲 Ejército al azar legal'); rb.onclick = () => { randomArmy(p); render(); }; const cb = el('button', 'ws-btn', 'Vaciar'); cb.onclick = () => { S.lists[p] = []; render(); }; tools.append(rb, cb); body.appendChild(tools);
        if (L.length) { body.appendChild(el('label', '', `Lista (${L.length} unidades)`)); const lc = el('div', 'ws-list');
          L.forEach((x, i) => { const d = sheet(x.name), row = el('div', 'ws-unit'), th = el('div', 'ws-th'); paint(th, x.name); const un = el('div', 'ws-un'); un.append(el('b', '', x.name), el('small', '', `${UC(d, x.count, L.slice(0, i + 1).filter(y => y.name === x.name).length)} pts · ${x.count} mod.`));
            const al = allowed(d), step = el('div', 'ws-step'), mn = el('button', '', '−'), pl = el('button', '', '+'); mn.onclick = () => { const k = al.indexOf(x.count); if (k > 0) { x.count = al[k - 1]; render(); } }; pl.onclick = () => { const k = al.indexOf(x.count); if (k < al.length - 1) { x.count = al[k + 1]; render(); } }; if (al.length > 1) step.append(mn, pl);
            const rm = el('button', 'ws-x', '✕'); rm.setAttribute('aria-label', 'Quitar'); rm.onclick = () => { L.splice(i, 1); render(); }; if (/^ACHILLES RIDGERUNNERS$/i.test(x.name)) { const gw = el('div', 'ws-gear'); x.gear = (x.gear || []).slice(0, x.count); for (let gi = 0; gi < x.count; gi++) { const sel = el('select', ''); [['', 'Flare launcher'], ['spotter', 'Spotter'], ['survey augur', 'Survey augur']].forEach(([v, t]) => { const o = el('option', '', t); o.value = v; if ((x.gear[gi] || '') === v) o.selected = true; sel.appendChild(o); }); sel.onchange = () => { x.gear[gi] = sel.value || null; }; gw.appendChild(sel); } un.append(gw); }   // Achilles Ridgerunners: equipo por modelo que sustituye al flare launcher (v1.7)
            row.append(th, un, step, rm); lc.appendChild(row); }); body.appendChild(lc); }
        body.appendChild(el('label', '', 'Añadir unidades'));
        const q = el('input'); q.type = 'search'; q.placeholder = 'Buscar unidad'; q.value = S.q; body.appendChild(q);
        const box = el('div'); box.style.marginTop = '8px'; body.appendChild(box);
        const list = () => { box.replaceChildren(); const t = norm(q.value); let n = 0;
          poolFor(p).filter(u => !t || norm(u.name).includes(t)).sort((a, b) => a.name.localeCompare(b.name)).forEach(u => { if (n++ > 120) return; const row = el('div', 'ws-unit'), th = el('div', 'ws-th'); paint(th, u.name); const un = el('div', 'ws-un'); un.append(el('b', '', u.name), el('small', '', `${u.points} pts`));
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
          res({ lists: S.lists.map(l => l.map(x => (x.gear && x.gear.some(Boolean) ? { name: x.name, count: x.count, gear: x.gear } : { name: x.name, count: x.count }))), layout: lay, size: S.size, edition: S.edition || '11e', scenery: S.scenery || null, theme: S.scenery ? null : (S.theme || null), dets: [0, 1].map(p => detAll(p)) });
        };
        bar.appendChild(go);
      };
      if (ai) { S.fac[1] = facs[Math.floor(Math.random() * facs.length)]; randomArmy(1); }
      [0, 1].forEach(p => ensureDet(p));
      render();
    });
  };
  // Índice de miniaturas sin abrir la preparación (al reanudar una partida guardada): define window.WHThumbIdx igual que la pantalla de preparación.
  root.WHSetup.loadThumbIdx = async function () {
    if (root.WHThumbIdx) return; const idx = new Map(), idx2 = new Map(); let cat = [];
    try { cat = await (await fetch('data/units.json')).json(); cat.forEach((x, i) => { if (!x.c) return; [x.n, ...(x.a || [])].forEach(n => { const k = norm(n); if (k && !idx.has(k)) idx.set(k, i); const k2 = sing(k); if (k2 && !idx2.has(k2)) idx2.set(k2, i); }); }); } catch (e) { }
      const AL = new Map(); try { const al = await (await fetch('data/unit_alias.json')).json(); for (const [k, v] of Object.entries(al)) AL.set(norm(k), v.i); } catch (e) { }
    const memo = new Map(); root.WHThumbIdx = name => { if (memo.has(name)) return memo.get(name); const k = norm(name); let r = AL.get(k) ?? idx.get(k) ?? idx2.get(sing(k)); if (r == null) { for (const [kk, i] of idx2) { if (kk.length > 5 && (kk.includes(sing(k)) || sing(k).includes(kk))) { r = i; break; } } } memo.set(name, r ?? -1); return r ?? -1; };
  };
})(window);
