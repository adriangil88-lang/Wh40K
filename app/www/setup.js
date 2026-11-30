// Selector de ejércitos: facción + unidades (con tamaño) para cada jugador. Devuelve {lists:[[{name,count}],[...]], layout}
(function (root) {
  root.WHSetup = function (db, layouts) {
    return new Promise(res => {
      const D = Array.isArray(db) ? db : Object.values(db), facs = [...new Set(D.map(u => (u.faction_keywords || [])[0]).filter(Boolean))].sort();
      const el = (t, s, x) => { const e = document.createElement(t); if (s) e.style.cssText = s; if (x) e.textContent = x; return e; };
      const root0 = el('div', 'position:fixed;inset:0;background:#111;color:#ddd;overflow:auto;padding:12px;z-index:20;font:14px sans-serif'); document.body.appendChild(root0);
      root0.appendChild(el('h3', '', 'Preparar batalla (Muster Armies: límites de composición de facción aplicados al empezar)'));
      const ls = el('select'); layouts.forEach(l => ls.add(new Option(l, l))); root0.appendChild(el('span', '', 'Escenario: ')); root0.appendChild(ls);
      const DL = (root.WH40K && root.WH40K.net && root.WH40K.net.detachmentList) ? root.WH40K.net.detachmentList() : [], detSel = [], lists = [[], []], tot = [el('div'), el('div')], facSel = [], allCk = [];
      const sz = el('select', 'margin-left:12px'); ['INCURSION', 'STRIKE FORCE', 'ONSLAUGHT'].forEach(x => sz.add(new Option(x, x))); sz.value = 'STRIKE FORCE'; root0.appendChild(el('span', '', ' Tamaño: ')); root0.appendChild(sz);
      [0, 1].forEach(p => {
        const box = el('div', 'margin:12px 0;padding:8px;border:1px solid #444'); box.appendChild(el('b', '', 'Jugador ' + (p + 1) + (p ? ' (IA)' : ' (tú)') + ': '));
        const fs = el('select'); facs.forEach(f => fs.add(new Option(f, f))); facSel[p] = fs; const ck = el('input'); ck.type = 'checkbox'; allCk[p] = ck; const us = el('select'); const n = el('input', 'width:50px'); n.type = 'number';
        const fill = () => { us.innerHTML = ''; D.filter(u => ck.checked || (u.faction_keywords || [])[0] === fs.value).forEach(u => us.add(new Option(u.name + ' · ' + u.points + 'pts', u.name))); upd(); };
        const upd = () => { const u = D.find(x => x.name === us.value); const RS = root.WH40K && root.WH40K.roster && root.WH40K.roster.sizeRange; const sr = u && RS ? RS(u) : { min: 1, max: 99 }; n.value = sr.min; n.min = sr.min || 1; n.max = sr.max || 99; n.title = (u && u.composition ? u.composition.map(c => c.n + ' ' + c.model).join(' + ') : '') + (sr.sizes ? ' · tamaños permitidos: ' + sr.sizes.map(a => a[0] === a[1] ? a[0] : a[0] + '-' + a[1]).join(' o ') : ''); };   // tamaño según roster.sizeRange (alternativas OR, rangos, líneas de equipo descartadas)
        fs.onchange = fill; ck.onchange = fill; us.onchange = upd; fill();
        const add = el('button', 'margin-left:6px', 'Añadir'); add.onclick = () => { let cnt = Math.max(+n.min || 1, Math.min(+n.max || 99, Math.round(+n.value) || +n.min || 1)); { const u0 = D.find(x => x.name === us.value), RS0 = root.WH40K && root.WH40K.roster && root.WH40K.roster.sizeRange, sr0 = u0 && RS0 ? RS0(u0) : null; if (sr0 && sr0.sizes && !sr0.sizes.some(a => cnt >= a[0] && cnt <= a[1])) cnt = sr0.sizes.map(a => a[0]).reduce((b, v) => Math.abs(v - cnt) < Math.abs(b - cnt) ? v : b); } lists[p].push({ name: us.value, count: cnt }); show(); };   // tamaño dentro del rango de la ficha
        const show = () => { tot[p].textContent = lists[p].map(x => x.name + ' ×' + x.count).join(' · '); };
        const clr = el('button', 'margin-left:6px', 'Vaciar'); clr.onclick = () => { lists[p].length = 0; show(); };
        const ds = el('select', 'max-width:260px;margin-left:6px'); ds.add(new Option('(sin destacamento)', '')); DL.forEach((d, i) => ds.add(new Option((d.faction ? d.faction + ' — ' : '') + d.detachment, i))); detSel[p] = ds; box.appendChild(el('span', '', ' Destacamento: ')); box.appendChild(ds);
        [fs, el('label', 'margin:0 6px', ' todas las facciones '), ck, us, n, add, clr, tot[p]].forEach(e => box.appendChild(e)); root0.appendChild(box);
      });
      const go = el('button', 'padding:10px 18px;font-size:16px', 'Empezar'); go.onclick = () => { if (!lists[0].length || !lists[1].length) return;
        const M = root.WH40K && root.WH40K.muster; if (M && M.validateArmy) { const errs = []; [0, 1].forEach(p => { const L = []; lists[p].forEach(x => { for (let i = 0; i < 1; i++) L.push({ name: x.name }); }); const r = M.validateArmy(L, sz.value, D, { faction: facSel[p].value.toUpperCase() }); r.errors.forEach(e => errs.push('J' + (p + 1) + ': ' + e)); }); if (errs.length && !confirm('Muster Armies:\n' + errs.join('\n') + '\n\n¿Empezar de todos modos?')) return; }
        root0.remove(); res({ lists, layout: ls.value, size: sz.value, dets: [0, 1].map(p => detSel[p].value === '' ? null : DL[+detSel[p].value]) }); };
      root0.appendChild(go);
    });
  };
})(window);
