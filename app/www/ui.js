// Interacción del jugador humano: unidades por popup (con resaltado en el tablero), movimiento por toque de destino.
(function (root) {
  const uname = u => u.name + (u.models ? ` (${u.models.filter(m => !m.destroyed).length})` : '');
  const sel = (title, units, optional) => WHPopups.decide({ type: 'one', title, optional, options: units.map(u => ({ label: uname(u), value: u })) });
  function pickPoint(canvas, K, hint, hud) {
    return new Promise((res, rejp) => {
      const cv = window.__c3 || canvas; let dn = null;   // solo vista 3D: un toque (sin arrastrar) elige el punto del suelo
      const bar = document.createElement('div'); bar.style.cssText = 'position:fixed;left:0;right:0;top:0;padding-top:calc(env(safe-area-inset-top) + 10px)!important;box-shadow:0 2px 10px #0008;background:#1d2026;color:#e8e6df;padding:10px;text-align:center;z-index:40';
      bar.textContent = hint + ' '; const b = document.createElement('button'); b.textContent = 'No mover'; b.style.cssText = 'padding:8px 14px;margin-left:8px';
      bar.appendChild(b); const ub = WHPopups.undoBtn && WHPopups.undoBtn(e => { cv.removeEventListener('pointerdown', hd); cv.removeEventListener('pointerup', h); bar.remove(); rejp(e); }); if (ub) bar.appendChild(ub); document.body.appendChild(bar);
      const done = v => { cv.removeEventListener('pointerdown', hd); cv.removeEventListener('pointerup', h); bar.remove(); res(v); };
      const hd = e => { dn = { x: e.clientX, y: e.clientY }; };
      const h = e => { if (!dn || Math.hypot(e.clientX - dn.x, e.clientY - dn.y) > 10) return; dn = null; if (window.__pick3d) { const p = window.__pick3d(e); if (p) done(p); return; } const r = cv.getBoundingClientRect(); done([(e.clientX - r.left) / r.width * 60, (e.clientY - r.top) / r.height * 44]); };
      cv.addEventListener('pointerdown', hd); cv.addEventListener('pointerup', h); b.onclick = () => done(null);
    });
  }
  // Roof Access / Trench Line / Skyshield: si el modelo queda dentro de la huella de una fortificación que le permite estar encima, se coloca a su altura (z = parte alta); si no, a ras de suelo
  function perchZ(W, game, m, x, y) {
    if (!game || !W.T || !W.T.perchError) return 0;
    for (const f of game.units) { if (f.location !== 'battlefield' || !W.U.unitHas(f, 'FORTIFICATION') || f.owner !== m.unit.owner) continue;
      for (const fm of W.U.alive(f)) { const top = (fm.z || 0) + (fm.h || 0); if (!(top > 0)) continue; const probe = { ...m, x, y, z: top, unit: m.unit, keywords: m.keywords, r: m.r, h: m.h, len: m.len, rot: m.rot };
        if (W.T.perchError(probe, game.units) === null && Math.hypot(fm.x - x, fm.y - y) <= (fm.r || 0) + m.r) return top; } }
    return 0;
  }
  function makeAsk(W, canvas, K, redraw, getGame) {
    let cache = null; const game_turn = () => { const g = getGame && getGame(); return g ? g.turn + ':' + g.phase : ''; };
    return async function (kind, p, pl) {
      if (p !== 0) return undefined;
      switch (kind) {
        case 'selectUnitToMove': return sel('Elige la unidad a mover', pl.units);
        case 'selectUnitToShoot': return sel('Elige la unidad que dispara', pl.units, pl.canStop);
        case 'selectUnitToCharge': return sel('Elige la unidad que carga', pl.units, pl.canStop);
        case 'selectUnitToFight': return sel('Elige la unidad que lucha', pl.units);
        case 'selectFriendlyUnit': return sel('Elige la unidad propia' + (pl.reason ? ' (' + pl.reason + ')' : ''), pl.units);
        case 'selectEnemyUnit': return sel('Elige la unidad enemiga' + (pl.reason ? ' (' + pl.reason + ')' : ''), pl.units);
        case 'selectFriendlyUnit': return sel('Elige la unidad amiga', pl.units || pl.options);
        case 'selectMoveType': return WHPopups.decide({ type: 'one', title: `Movimiento de ${pl.unit.name}`, options: pl.types.map(t => ({ label: t, value: t })) });
        case 'selectShootingType': return WHPopups.decide({ type: 'one', title: `Tipo de disparo o acción de ${pl.unit.name}`, options: pl.types.map(t => ({ label: String(t.name || t), value: t })) });
        case 'selectTarget': return sel('Elige el objetivo' + (pl.weapon ? ' de ' + (pl.weapon.name || 'el arma') : ''), pl.options);
        case 'selectChargeTargets': return WHPopups.decide({ type: 'many', title: 'Elige objetivos de la carga', max: pl.max, options: pl.options.map(u => ({ label: uname(u), value: u })) });
        case 'selectPileInTargets': case 'selectConsolidateTargets': return WHPopups.decide({ type: 'many', title: 'Elige las unidades enemigas', options: pl.options.map(u => ({ label: uname(u), value: u })) });
        case 'selectMeleeTargets': { const u = await sel('Elige el objetivo cuerpo a cuerpo', pl.options); return [{ unit: u }]; }
        case 'selectTerrain': return WHPopups.decide({ type: 'one', title: 'Elige el elemento de terreno' + (pl.reason ? ' (' + pl.reason + ')' : ''), options: (pl.features || []).map(f => ({ label: String(f.id), value: f })) });
        case 'selectObjective': return WHPopups.decide({ type: 'one', title: 'Elige el objetivo', options: (pl.objectives || pl.options).map(o => ({ label: String(o.id), value: o })) });
        case 'selectOption': return WHPopups.decide({ type: 'one', title: 'Elige una opción' + (pl.reason ? ' (' + pl.reason + ')' : ''), options: pl.options.map(o => ({ label: String(o.name || o.label || o.text || o), value: o })) });
        case 'selectWeaponGroup': return WHPopups.decide({ type: 'one', title: 'Resolver el siguiente grupo de armas', options: pl.groups.map((g, i) => ({ label: 'Grupo ' + (i + 1) + ' · ' + (g[0] && g[0].weapon && g[0].weapon.name || ''), value: g })) });
        case 'useStratagem': {
          const o = await WHPopups.decide({ type: 'one', optional: true, title: 'Ventana de estratagema: ' + pl.window, options: pl.options.map(x => ({ label: x.name + ' (' + x.cp + 'CP)', value: x })) });
          if (!o) return null; let target = o.targets && o.targets[0];
          if (o.targets && o.targets.length > 1) target = await WHPopups.decide({ type: 'one', title: o.name + ': elige objetivo', options: o.targets.map(t => ({ label: t.name ? uname(t) : String(t.id || t), value: t })) });
          return { name: o.name, target };
        }
        case 'declareFormations': {
          const r = await WHPopups.decide({ type: 'many', optional: true, title: 'Declarar formaciones: ¿qué unidades empiezan en reservas estratégicas? (máx. 50% de puntos)', options: pl.units.map(u => ({ label: uname(u), value: u })) });
          return { reserves: (r || []).map(u => u.id) };
        }
        case 'superHeavyMobile': return WHPopups.decide({ type: 'one', title: `${pl.unit.name} (SUPER-HEAVY WALKER): ¿tendrá la palabra clave MOBILE hasta el fin de este movimiento? Al acabar, D6: con 1 queda en battle-shock.`, options: [{ label: 'Sí (MOBILE)', value: true }, { label: 'No', value: false }] });
        case 'selectModel': { const ms = pl.models || (pl.group && pl.group.models); if (!pl.reason || !ms || ms.length < 2) return undefined;
          return WHPopups.decide({ type: 'one', title: pl.reason, options: ms.map((m, i) => ({ label: `Modelo ${i + 1}${m.name ? ' ' + m.name : ''} (${Math.round(m.x * 10) / 10}", ${Math.round(m.y * 10) / 10}")`, value: m })) }); }
        case 'attachLeader': return sel(`${pl.unit.name} (${pl.role === 'support' ? 'Apoyo' : 'Líder'}): ¿a qué unidad se adjunta?${pl.mandatory ? '' : ' (opcional)'}`, pl.options, !pl.mandatory);
        case 'selectWeapons': {
          const names = pl.options.map(w => w.name || String(w)); if (new Set(names).size <= 1 && pl.options.length <= 1) return undefined;
          const key = (pl.unit && pl.unit.id) + ':' + (game_turn()) + ':' + names.join('|'); cache = cache || {};
          if (!cache[key]) { const r = await WHPopups.decide({ type: 'many', title: `Armas de ${pl.unit.name} (cada modelo con las mismas armas usa esta elección; no marcar ninguna = todas)`, options: pl.options.map(w => ({ label: String(w.name || w), value: w.name })) }); cache[key] = (r && r.length) ? r : names; }
          return pl.options.filter(w => cache[key].includes(w.name));
        }
        case 'selectUnitToDeploy': return sel('Elige la siguiente unidad a desplegar', pl.units);
        case 'placeFleetMarker': {   // Fleet Commander: marcador 1 en cualquier punto; marcador 2 a ≤12" del centro del primero
          const from = pl.from; const pt = await pickPoint(canvas, K, from ? `Fleet Commander: toca dónde colocar el segundo marcador (a 12" o menos del primero, en ${Math.round(from.x * 10) / 10}", ${Math.round(from.y * 10) / 10}")` : 'Fleet Commander: toca dónde colocar el primer marcador');
          if (!pt) return null; let x = pt[0], y = pt[1];
          if (from) { const d = Math.hypot(x - from.x, y - from.y); if (d > (pl.within || 12)) { x = from.x + (x - from.x) / d * (pl.within || 12); y = from.y + (y - from.y) / d * (pl.within || 12); } }
          return { x, y }; }
        case 'placeReturnedModel': { const pt = await pickPoint(canvas, K, `${pl.unit.name}: toca dónde colocar el modelo que regresa (a 2" o menos de un modelo de la unidad, sin solapar)`); return pt ? { x: pt[0], y: pt[1] } : null; }
        case 'placeTunnelMarker': { const pt = await pickPoint(canvas, K, `Tunnel Marker: toca dónde colocarlo (a 1" o menos de ${pl.unit.name} y a más de 3" de enemigos)`); return pt ? { x: pt[0], y: pt[1] } : null; }
        case 'setUpUnit': case 'scoutSetUp': {
          const u = pl.unit, ms = W.U.alive(u), step = 2 * Math.max(...ms.map(m => m.r)) + 0.1; let per = Math.ceil(Math.sqrt(ms.length));
          const pt = await pickPoint(canvas, K, pl.kind === 'deploy' || kind === 'scoutSetUp' ? `Toca dónde desplegar ${u.name}${kind === 'scoutSetUp' ? ' (Scouts: totalmente dentro de tu zona de despliegue)' : ' (dentro de tu zona)'}` : pl.transport ? `Toca dónde colocar ${u.name} al desembarcar (cerca de ${pl.transport.name})` : `Toca dónde colocar ${u.name} (${pl.kind === 'ingress' ? 'llegada desde reservas: a menos de 6" de un borde y a más de 8" de enemigos' : pl.kind || 'colocación'})`); if (!pt) return null;
          const BW = (getGame() && getGame().scenario && getGame().scenario.board) || { w: 60, h: 44 };
          // ingress sin Deep Strike: la formación se pega al borde más cercano al toque (todo el modelo a ≤ 6" del borde) y se extiende a lo largo de él
          const edge = pl.kind === 'ingress' && !pl.deep ? [pt[0], pt[1], BW.w - pt[0], BW.h - pt[1]].reduce((b, v, i, a) => v < a[b] ? i : b, 0) : -1, r0 = ms[0].r;
          // desembarco: la formación arranca pegada al modelo del transporte más cercano al toque (hacia el toque) y se extiende en tangente; así queda a la distancia que pide el motor
          const tms = pl.transport ? W.U.alive(pl.transport).filter(x => x.onBattlefield !== false) : [], tm = tms.reduce((b, x) => (!b || Math.hypot(x.x - pt[0], x.y - pt[1]) < Math.hypot(b.x - pt[0], b.y - pt[1]) ? x : b), null);
          const nrm = tm ? (() => { const dx = pt[0] - tm.x, dy = pt[1] - tm.y, L = Math.hypot(dx, dy) || 1; return [dx / L, dy / L]; })() : null;
          let cols = Math.min(per, ms.length), rows = Math.ceil(ms.length / per); let ctr = [pt[0], pt[1]];
          if (pl.kind === 'deploy' && !tm && edge < 0 && getGame() && getGame().inOwnZone) {   // despliegue: la formación debe quedar entera en tu zona; si el toque la saca, se desplaza al punto válido más cercano
            const G = getGame(), okAt = (cx, cy) => ms.every((m, i) => G.inOwnZone({ x: cx + ((i % per) - (cols - 1) / 2) * step, y: cy + (Math.floor(i / per) - (rows - 1) / 2) * step, r: m.r }, u.owner));
            if (!okAt(ctr[0], ctr[1])) { let best = null, bd = 1e9; for (let dx = -12; dx <= 12; dx += 0.5) for (let dy = -12; dy <= 12; dy += 0.5) { const d = dx * dx + dy * dy; if (d < bd && okAt(pt[0] + dx, pt[1] + dy)) { bd = d; best = [pt[0] + dx, pt[1] + dy]; } } if (best) ctr = best; } }
          if (pl.kind === 'deploy' && !tm && edge < 0 && getGame() && getGame().validateSetUp) {   // despliegue: si el toque solapa peanas o terreno, se desplaza al punto válido más cercano (en espiral)
            const G = getGame(), each = m => (G.inOwnZone ? (G.inOwnZone(m, u.owner) ? null : 'x') : null);
            const test = (cx, cy, pp) => { const cc = Math.min(pp, ms.length), rr = Math.ceil(ms.length / pp); const sv = ms.map(m => ({ x: m.x, y: m.y, z: m.z, rot: m.rot, onBattlefield: m.onBattlefield })), loc = u.location; try { return G.validateSetUp(u, { models: ms.map((m, i) => ({ id: m.id, x: cx + ((i % pp) - (cc - 1) / 2) * step, y: cy + (Math.floor(i / pp) - (rr - 1) / 2) * step })) }, { each }).ok; } catch (e) { return false; } finally { ms.forEach((m, i) => Object.assign(m, sv[i])); u.location = loc; } };
            if (!test(ctr[0], ctr[1], per)) { const pps = [...new Set([per, per + 1, per - 1, per + 2, per - 2, per + 4, 1, ms.length, Math.ceil(ms.length / 2)])].filter(x => x >= 1 && x <= ms.length); let found = null; for (let rad = 0; rad <= 16 && !found; rad += 0.5) for (let a = 0; a < (rad ? 24 : 1) && !found; a++) for (const pp of pps) { const cx = ctr[0] + Math.cos(a / 24 * 6.2832) * rad, cy = ctr[1] + Math.sin(a / 24 * 6.2832) * rad; if (test(cx, cy, pp)) { found = [cx, cy, pp]; break; } } if (found) { ctr = [found[0], found[1]]; per = found[2]; cols = Math.min(per, ms.length); rows = Math.ceil(ms.length / per); } } }
          const place = (i) => { if (tm && edge < 0) { const off = (tm.r || 1) + r0 + 0.15 + (i % 2) * step, tg = Math.floor(i / 2) * step; return [tm.x + nrm[0] * off - nrm[1] * tg, tm.y + nrm[1] * off + nrm[0] * tg]; }
            if (edge < 0) return [ctr[0] + ((i % per) - (cols - 1) / 2) * step, ctr[1] + (Math.floor(i / per) - (rows - 1) / 2) * step];   // formación centrada en el toque
            const a = (i % 2) * step + r0 + 0.05, b = Math.floor(i / 2) * step;
            return edge === 0 ? [a, pt[1] + b] : edge === 1 ? [pt[0] + b, a] : edge === 2 ? [BW.w - a, pt[1] + b] : [pt[0] + b, BW.h - a]; };
          return { models: ms.map((m, i) => { const [x, y] = place(i), z = perchZ(W, getGame(), m, x, y); return z ? { id: m.id, x, y, z } : { id: m.id, x, y }; }) };
        }
        case 'moveUnit': {
          const u = pl.unit, ms = W.U.alive(u); const pt = await pickPoint(canvas, K, `Toca el destino de ${u.name}`);
          if (!pt) return null; const cx = ms.reduce((s, m) => s + m.x, 0) / ms.length, cy = ms.reduce((s, m) => s + m.y, 0) / ms.length;
          const mx = new Map((pl.max || []).map(x => [x.id, x.max])); let dx = pt[0] - cx, dy = pt[1] - cy; const L = Math.hypot(dx, dy) || 1;
          const cap = Math.min(...ms.map(m => mx.get(m.id) ?? 6)), d = Math.min(L, cap); dx = dx / L * d; dy = dy / L * d;
          return { models: ms.map(m => { const q = [m.x + dx, m.y + dy], z = perchZ(W, getGame(), m, q[0], q[1]); return z ? { id: m.id, path: [q], z } : { id: m.id, path: [q] }; }) };
        }
      }
      if (kind === 'assignEnhancement') {   // Muster Armies 25.04: una mejora por unidad CHARACTER, sin repetir; el jugador elige mejora y unidad
        const opts = []; for (const o of pl.options) for (const u of o.units) opts.push({ label: `${o.enhancement.name}${o.enhancement.pts != null ? ' (' + o.enhancement.pts + ' pts)' : ''} → ${uname(u)}${o.enhancement.text ? ' — ' + o.enhancement.text : ''}`, value: { enhancement: o.enhancement, unit: u } });
        return WHPopups.decide({ type: 'one', title: `Mejoras de ${pl.detachment}: asigna una (te quedan ${pl.remaining})`, optional: true, options: opts });
      }
      if (W.asks.ASKS[kind]) { const d = W.asks.describe(kind, pl); if (d.auto1 && d.type === 'one' && !d.optional && d.options.length <= 1) return d.options.length ? d.options[0].value : undefined; return WHPopups.decide(d); }
      return undefined;
    };
  }
  root.WHUI = { makeAsk };
})(window);
