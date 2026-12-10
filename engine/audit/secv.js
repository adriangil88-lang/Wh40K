'use strict';
// Oráculo SECV: recalcula, desde el TEXTO de cada carta secundaria vigente (missions_exact.json), los PV (sin topes de ronda/total) que debía dar cada
// carta activa al final de cada turno, con un libro mayor propio (modelDestroyed/unitDestroyed) y geometría propia, y los compara con st.log del motor.
const CARDS = require('../../missions/missions_exact.json'), LAY = require('../layouts').LAYOUTS;
const KEYS = require('../secondaries').KEYS;
const TT = require('../terrain');
const W_ = 60, H_ = 44, CX = 30, CY = 22;
const pip = (pt, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > pt[1]) !== (yj > pt[1]) && pt[0] < (xj - xi) * (pt[1] - yi) / (yj - yi) + xi) c = !c; } return c; };
let OV = 'out';   // peanas ovaladas: 'out' = unidades con alguna peana oval se ignoran; 'in' = se tratan como círculos (si ambas dan igual, el resultado es seguro)
const hasOval = u => (u.models || []).some(m => !m.destroyed && m.onBattlefield && (m.len || m.hull));
const rad = m => (m.len || m.hull) && OV === 'big' ? (m.r || 0) + (m.len || 0) : (m.r || 0);
const liv = u => (OV === 'out' && hasOval(u)) ? [] : (u.models || []).filter(m => !m.destroyed && m.onBattlefield).map(m => (m.len || m.hull) ? Object.assign(Object.create(m), { r: rad(m) }) : m);
const kw = m => new Set([...(m.keywords || []), ...(((m.unit || {}).keywords) || [])].map(k => String(k).toUpperCase()));
const ukw = u => new Set((u.models || []).flatMap(m => [...kw(m)]));
const pts = m => { const a = [[m.x, m.y]]; for (let i = 0; i < 8; i++) a.push([m.x + m.r * Math.cos(i * Math.PI / 4), m.y + m.r * Math.sin(i * Math.PI / 4)]); return a; };
const dist = (m, x, y) => Math.hypot(m.x - x, m.y - y) - (m.r || 0);
function install(g, { viol, bump }) {
  const L = { md: [], ud: [], pre: null }, LY = LAY[g.layout && g.layout.id], ap = g.layout ? g.layout.attackerPlayer : 0; if (!LY) return;
  const zp = who => LY[who === ap ? 'attacker' : 'defender'];
  const inZ = (who, x, y) => zp(who).some(pl => pip([y, x], pl)) && !(LY.cut || []).some(d => Math.hypot(y - d.c[0], x - d.c[1]) < d.r);    // x,y motor → página (y,x)
  const side = (px, py) => { const [[x0, y0], [x1, y1]] = LY.line; return (x1 - x0) * (py - y0) - (y1 - y0) * (px - x0); };
  const zsign = who => { const v = zp(who)[0]; const cx = v.reduce((s, q) => s + q[0], 0) / v.length, cy = v.reduce((s, q) => s + q[1], 0) / v.length; return Math.sign(side(cx, cy)); };
  const inTerr = (who, x, y) => Math.sign(side(y, x)) === zsign(who);
  const anyIn = (u, f) => liv(u).some(m => pts(m).some(([x, y]) => f(x, y)));
  const whollyIn = (u, f) => liv(u).length > 0 && liv(u).every(m => pts(m).every(([x, y]) => f(x, y)));
  const nml = (x, y) => !(inZ(0, x, y) || inZ(1, x, y));
  g.on('startOfBattle', async () => { g.units.forEach(u => { u.__oss = (u.models || []).length; }); });
  g.on('modelDestroyed', async (gg, m) => { L.md.push({ o: m.unit.owner, turn: gg.turn, ch: kw(m).has('CHARACTER'), W: +((m.prof || {}).W) || 0 }); });
  g.on('unitDestroyed', async (gg, u) => { L.ud.push({ o: u.owner, turn: gg.turn, ss: u.__oss || 0, u }); });
  const sec = () => g.secondaries;
  function items(name, who, active, mode) {      // → VP esperados (sin topes de ronda/total) para una carta activa
    const c = CARDS[KEYS[name]], st = sec().st[who], opp = 1 - who, r = g.round; let tot = 0;
    const my = g.units.filter(u => u.owner === who && u.location === 'battlefield' && liv(u).length), th = g.units.filter(u => u.owner === opp && u.location === 'battlefield' && liv(u).length);
    const ok = u => !ukw(u).has('AIRCRAFT') && !u.battleShocked;
    const md = L.md.filter(d => d.o === opp && d.turn === g.turn), ud = L.ud.filter(d => d.o === opp && d.turn === g.turn);
    const obs = g.scenario.objectives || [], home = (o, q) => o.role === 'home' + q;
    const F = {
      'For each enemy CHARACTER model destroyed this turn.': () => md.filter(d => d.ch).length,
      'For each of those models with a W of 4 or more.': () => md.filter(d => d.ch && d.W >= 4).length,
      'One or more enemy CHARACTER models were destroyed this turn.': () => +md.some(d => d.ch),
      'All enemy CHARACTER models have been destroyed during the battle.': () => +(L.md.some(d => d.o === opp && d.ch) && !g.units.some(u => u.owner === opp && (u.models || []).some(m => !m.destroyed && kw(m).has('CHARACTER')))),
      'For each enemy model with a Wounds characteristic of 10 or more that is destroyed this turn.': () => md.filter(d => d.W >= 10).length,
      'One or more enemy models with a Wounds characteristic of 10 or more were destroyed this turn.': () => +md.some(d => d.W >= 10),
      'For each enemy unit that started the turn within range of one or more objectives and is destroyed.': () => ud.filter(d => g.__sh && g.__sh.startIn.has(d.u)).length,
      'For each enemy unit with a starting strength of 13 or more that is destroyed this turn.': () => ud.filter(d => d.ss >= 13).length,
      'One or more enemy units with a starting strength of 13 or more were destroyed this turn.': () => +ud.some(d => d.ss >= 13),
      'For each enemy unit destroyed this turn.': () => ud.length,
      "There are more friendly units than enemy units (excluding AIRCRAFT and battle-shocked units) wholly within No Man's Land.": () => +(my.filter(ok).filter(u => whollyIn(u, nml)).length > th.filter(ok).filter(u => whollyIn(u, nml)).length),
      "You control two or more objectives within No Man's Land (excluding your home objective).": () => +(obs.filter(o => nml(o.x, o.y) && !home(o, who) && o.controller === who).length >= 2),
      'You control your tempting target.': () => +(!!st.target && st.target.controller === who),
      "You control your opponent's home objective and/or each expansion objective.": () => { const ex = obs.filter(o => o.role === 'expansion'); return +(obs.some(o => home(o, opp) && o.controller === who) || (ex.length > 0 && ex.every(o => o.controller === who))); },
      'You control your home objective.': () => +obs.some(o => home(o, who) && o.controller === who),
      'No enemy units are within your deployment zone.': () => +!th.some(u => anyIn(u, (x, y) => inZ(who, x, y))),
      'A terrain area was plundered this turn.': () => ((g.mission.turnFlags || []).some(f => f.p === who && f.turn === g.turn && f.flag === 'plundered') ? 1 : 0),
      'One objective was cleansed by your army this turn.': () => +((g.mission.turnFlags || []).filter(f => f.p === who && f.turn === g.turn && f.flag === 'cleansed').length === 1),
      'Two or more objectives were cleansed by your army this turn.': () => +((g.mission.turnFlags || []).filter(f => f.p === who && f.turn === g.turn && f.flag === 'cleansed').length >= 2),
    };
    F["For each friendly unit (excluding AIRCRAFT and battle-shocked units) wholly within your opponent's deployment zone."] = () => my.filter(ok).filter(u => whollyIn(u, (x, y) => inZ(opp, x, y))).length;
    F['For each objective guarded by your army.'] = () => (st.guards || []).filter(q => { const o = obs.find(x => x.id === q.objId); return o && o.controller === who && q.unit.location === 'battlefield' && liv(q.unit).length && liv(q.unit).some(m => TT.inRange(m, o, g.scenario)); }).length;
    const near = (u, d) => liv(u).some(m => dist(m, CX, CY) <= d);
    F['One or more friendly units (excluding AIRCRAFT and battle-shocked units) are within 3" of the centre of the battlefield, and no enemy units are within 3" of the centre of the battlefield.'] = () => +(my.filter(ok).some(u => near(u, 3)) && !th.some(u => near(u, 3)));
    F['One or more friendly units (excluding AIRCRAFT and battle-shocked units) are within 3" of the centre of the battlefield, and no enemy units are within 6" of the centre of the battlefield.'] = () => +(my.filter(ok).some(u => near(u, 3)) && !th.some(u => near(u, 6)));
    const quarters = () => { const qs = new Set(); for (const u of my.filter(ok)) { if (liv(u).some(m => dist(m, CX, CY) <= 6)) continue; const q = new Set(liv(u).flatMap(m => pts(m)).map(([x, y]) => (x < CX ? 0 : 1) + (y < CY ? 0 : 2))); if (q.size === 1) qs.add([...q][0]); } return qs.size; };
    F['You have a presence in two table quarters.'] = () => +(quarters() >= 2); F['You have a presence in three table quarters.'] = () => +(quarters() >= 3); F['You have a presence in four table quarters.'] = () => +(quarters() >= 4);
    const edges = u => { const e = []; for (const m of liv(u)) { if (m.x - m.r <= 6) e.push('L'); if (W_ - (m.x + m.r) <= 6) e.push('R'); if (m.y - m.r <= 6) e.push('T'); if (H_ - (m.y + m.r) <= 6) e.push('B'); } return new Set(e); };
    F['One or more friendly units (excluding AIRCRAFT and battle-shocked units) are within 6" of one or more battlefield edges and not within your territory.'] = () => +my.filter(ok).some(u => edges(u).size && !anyIn(u, (x, y) => inTerr(who, x, y)));
    const opp2 = (a, b) => (a === 'L' && b === 'R') || (a === 'R' && b === 'L') || (a === 'T' && b === 'B') || (a === 'B' && b === 'T');
    F['Two or more friendly units (excluding AIRCRAFT and battle-shocked units) are within 6" of opposite battlefield edges and one or more of those units is not within 5VP your territory.'] = () => { const us = my.filter(ok); for (const a of us) for (const b of us) if (a !== b) for (const ea of edges(a)) for (const eb of edges(b)) if (opp2(ea, eb) && (!anyIn(a, (x, y) => inTerr(who, x, y)) || !anyIn(b, (x, y) => inTerr(who, x, y)))) return 1; return 0; };
    const bu = st.beacon, onB = !!bu && bu.location === 'battlefield' && liv(bu).length > 0;
    F['Your beacon unit is on the battlefield and not within your deployment zone.'] = () => +(onB && !anyIn(bu, (x, y) => inZ(who, x, y)));
    F['Your beacon unit is on the battlefield and not within your territory.'] = () => +(onB && !anyIn(bu, (x, y) => inTerr(who, x, y)));
    const tag = mode === 'fixed' ? 'FIXED' : 'TACTICAL';
    for (const s of c.scoring || []) {
      if (/FIXED|TACTICAL/.test(s.section) && !s.section.includes(tag)) continue;
      const S = s.section.toUpperCase(); if (/SECOND BATTLE ROUND ONWARDS/.test(S) && r < 2) continue;
      const w = (s.when || 'End of your turn').toLowerCase();
      const slot = /while this card is active|either player|end of a turn/.test(w) ? true : /opponent's turn/.test(w) ? !active : /end of your turn/.test(w) ? active : active;
      if (!slot) continue;
      let sect = 0, best = 0, prev = false;
      for (const it of s.items) {
        const f = F[it.text.replace(/\s+/g, ' ').trim()]; if (!f) { bump('secv:sinFormula'); L.unk = (L.unk || new Set()).add(name + ': ' + it.text); continue; }
        const n = f(); let vp = n * it.vp; if (it.max_vp) vp = Math.min(vp, it.max_vp);
        if (it.combine === 'OR') { if (n > 0) best = Math.max(best, vp); continue; }
        if (it.cumulative) { if (prev && n > 0) sect += vp; continue; }
        prev = n > 0; if (n > 0) sect += vp;
      }
      tot += Math.max(sect, best);
    }
    return tot;
  }
  g.hooks.missionEndOfTurn = g.hooks.missionEndOfTurn || []; g.hooks.missionEndOfTurn.unshift(async (gg, p) => {
    if (!sec() || !sec().setup) return; L.pre = [];
    for (const who of [p, 1 - p]) { const st = sec().st[who]; for (const name of st.active) { if (!KEYS[name]) continue; let exp = null; try { OV = 'out'; const a = items(name, who, who === p, st.mode); OV = 'big'; const b = items(name, who, who === p, st.mode); OV = 'small'; const c = items(name, who, who === p, st.mode); OV = 'out'; if (a === b && b === c) exp = a; else bump('secv:ovalSkip'); } catch (e) { viol('SECV-ERR', `${name}: ${e.message}`); } const dbg = name === 'CENTRE GROUND' ? JSON.stringify(g.units.filter(u => u.location === 'battlefield').flatMap(u => (u.models || []).filter(m => !m.destroyed && m.onBattlefield && Math.hypot(m.x - CX, m.y - CY) < 12).map(m => [u.owner, u.name, +m.x.toFixed(1), +m.y.toFixed(1), m.r, !!(m.len || m.hull), !!u.battleShocked, [...ukw(u)].includes('AIRCRAFT')]))) : name === 'DEFEND STRONGHOLD' ? JSON.stringify({ home: (g.scenario.objectives || []).filter(o => o.role === 'home' + who).map(o => [o.id, o.controller]), log: sec().st[who].log.slice(-2), active: who === p, rd: gg.round }) : null; L.pre.push({ who, name, exp, dbg, n0: st.log.length, round: gg.round, turn: gg.turn }); } }
  });
  g.on('missionEndOfTurn', async (gg, p) => {
    if (!L.pre) return; for (const e of L.pre) { if (e.exp === null) continue; const st = sec().st[e.who]; const got = st.log.slice(e.n0).filter(x => x.card === e.name && x.turn === e.turn).reduce((t, x) => t + x.raw, 0);
      bump('secv:cartas'); if (e.exp > 0) bump('secv:conPV');
      if (got !== e.exp) viol('SECV', `R${e.round} T${e.turn} J${e.who + 1} «${e.name}» (${st.mode}): oráculo ${e.exp} PV, motor ${got}` + (e.dbg ? ' | ' + e.dbg : '')); }
    L.pre = null;
  });
  return L;
}
module.exports = { install };
