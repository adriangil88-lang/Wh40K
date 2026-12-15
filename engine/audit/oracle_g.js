// Oráculo G: escenarios dirigidos que la IA casi nunca genera. Cada caso se construye a mano y se comprueba contra el texto del reglamento (no contra el motor).
//   G-EMB  Transporte destruido (18.03, 18.05, 24.08, 06.03): desembarco de emergencia con 1-3 unidades, entorno vacío o abarrotado de enemigos.
// Uso: node audit/oracle_g.js [semilla=1] [casos=120]
const assert = require('assert'); const R = require('../roster'), { Game } = require('../index'), UA = require('../unitabil'), U = require('../unit'); const { AI } = require('../ai');
const db = R.loadDB(), SEED = +process.argv[2] || 1, N = +process.argv[3] || 120; let s = SEED * 7919 + 3; const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296, pick = a => a[Math.floor(rnd() * a.length)];
const VIOL = new Map(), viol = (id, msg) => { const v = VIOL.get(id) || { n: 0, ex: [] }; v.n++; if (v.ex.length < 4) v.ex.push(msg); VIOL.set(id, v); }; const seen = {};
const TR = db.filter(u => { if (u.legends || !u.slug) return false; try { const x = R.makeUnit(db, u.name, { owner: 0 }); return !!(x.capacity && x.capacity.allow); } catch (e) { return false; } });
const PAX = db.filter(u => !u.legends && u.slug && u.points && !(u.keywords || []).some(k => /^(TRANSPORT|AIRCRAFT|FORTIFICATION|MONSTER|VEHICLE)$/.test(k)));
const place = (u, x, y, step = 1.4) => { u.location = 'battlefield'; u.models.forEach((m, i) => { m.x = x + (i % 6) * step; m.y = y + Math.floor(i / 6) * step; m.onBattlefield = true; }); };
const circ = m => ({ x: m.x, y: m.y, r: m.r || 0.5 });
const gapC = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) - a.r - b.r;
(async () => {
  for (let k = 0; k < N; k++) {
    const tdef = pick(TR); let t, pax = [];
    try { t = R.makeUnit(db, tdef.name, { owner: 0 }); } catch (e) { continue; } if (!t.capacity) continue; const g0 = { n: 0 };
    for (let tries = 0; tries < 30 && pax.length < 1 + Math.floor(rnd() * 3); tries++) { const pd = pick(PAX); let u; try { u = R.makeUnit(db, pd.name, { owner: 0 }); } catch (e) { continue; } if (!t.capacity.allow(u)) continue; if (pax.some(x => x.name === u.name)) continue; pax.push(u); }
    if (!pax.length) continue;
    const crowd = pick([0, 0, 1, 2, 3]), foes = []; for (let i = 0; i < crowd * 3; i++) { try { foes.push(R.makeUnit(db, pick(PAX).name, { owner: 1 })); } catch (e) {} }
    const g = new Game({ units: [t, ...pax, ...foes], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: SEED * 100 + k, stratagems: [] }); const msgs = []; g.notify = async m => msgs.push(String(m));
    const ai = new AI(0, {}, { eps: 0, rng: () => 0.5 }); const h = ai.handler(g); g.ask = async (kk, p, pl, d) => h(kk, p, pl, d); UA.install(g);
    place(t, 28, 20, 2.2); let okEmb = true; for (const u of [...pax]) { place(u, 28, 28); if (!g.canEmbark(u, t, { dist: 6 })) { pax = pax.filter(x => x !== u); u.location = 'reserves'; continue; } await g.embark(u, t); }
    if (!pax.length || !t.embarked.length) continue;
    // enemigos alrededor del transporte, a 0-12" de distancia
    foes.forEach((f, i) => { const ang = rnd() * 6.283, d = 1 + rnd() * 9, cx = t.models[0].x + Math.cos(ang) * d, cy = t.models[0].y + Math.sin(ang) * d; place(f, Math.max(1, Math.min(55, cx)), Math.max(1, Math.min(40, cy)), 1.2); });
    const before = new Map(pax.map(u => [u, { n: U.alive(u).length, w: U.alive(u).reduce((a, m) => a + m.wounds, 0), mv: U.alive(u).every(m => /MONSTER|VEHICLE/.test(U.modelKw(m).join('|'))) }]));
    // dados dirigidos: tiradas de peligro fijadas (patrón) y registro de todas
    const pat = pick(['none', 'all', 'mixed']), rolls = []; const q = []; const total = pax.reduce((a, u) => a + before.get(u).n, 0); for (let i = 0; i < total; i++) q.push(pat === 'none' ? 4 : pat === 'all' ? 1 : (rnd() < 0.5 ? 1 : 5));
    const d6 = g.dice.d6.bind(g.dice); let qi = 0; g.dice.d6 = () => { const v = qi < q.length ? q[qi++] : d6(); rolls.push(v); return v; };
    const T0 = t.models.filter(m => m.onBattlefield).map(circ), tm = t.models.map(m => ({ ...circ(m) })); const hadFoes = foes.map(f => [f, U.alive(f).length]);
    g.phase = 'shooting'; g.active = 1; g.round = 2;
    for (const m of t.models) { m.wounds = 0; m.destroyed = true; g.destroyedNow.push({ m, byAttack: true }); } await g.flushDestroyed();
    if (process.env.DBG && k === +process.env.DBG) console.log(msgs.join('\n'), JSON.stringify(pax.map(u=>[u.name,u.location,u.models.map(m=>[m.x,m.y,m.r,m.destroyed])])), JSON.stringify(tm), 'rolls', rolls);
    const tag = `${t.name} [${pax.map(u => u.name).join('+')}] pat=${pat} crowd=${crowd} caso ${k}`; seen.casos = (seen.casos || 0) + 1; if (crowd) seen.abarrotado = (seen.abarrotado || 0) + 1; if (pax.length > 1) seen.multi = (seen.multi || 0) + 1;
    // G-EMB-1: nadie queda embarcado; el transporte no conserva pasajeros
    if (t.embarked && t.embarked.length) viol('G-EMB-1', `${tag}: el transporte destruido conserva pasajeros embarcados`);
    let bi = 0; const dd = msgs.some(x => /DEADLY DEMISE/i.test(x));   // 24.08: tras los desembarcos, D6; con 6 cada unidad a 6" sufre X heridas mortales (puede matar a las recién desembarcadas)
    for (const u of pax) {
      const b = before.get(u), n0 = b.n, rs = rolls.slice(bi, bi + n0); bi += n0;
      if (u.location === 'embarked') { viol('G-EMB-1', `${tag}: ${u.name} sigue embarcada`); continue; }
      // G-EMB-2 (06.03): una tirada de peligro por modelo; 1-2 falla y causa 1 herida mortal (3 si todos los modelos son MONSTER/VEHICLE)
      const fails = rs.filter(v => v <= 2).length, mortal = fails * (b.mv ? 3 : 1);
      const al = U.alive(u), placed = al.filter(m => m.onBattlefield);
      // G-EMB-3 (18.05 AFTER MOVING): battle-shocked y sin poder declarar carga hasta el final del turno
      if (placed.length) { if (!u.battleShocked) viol('G-EMB-3', `${tag}: ${u.name} desembarcó de emergencia y no está en battle-shock`); if (!g.tf(u).noCharge) viol('G-EMB-3', `${tag}: ${u.name} puede declarar carga tras el desembarco de emergencia`); }
      // G-EMB-4 (18.05 WHILE MOVING): modelos colocados «wholly within» 6" del transporte (hueco entre peanas + diámetro <= 6)
      for (const m of placed) { const gap = Math.min(...tm.map(x => gapC(circ(m), x))); if (gap + 2 * (m.r || 0.5) > 6 + 1e-6) viol('G-EMB-4', `${tag}: ${u.name} colocada fuera de 6" del transporte (hueco ${gap.toFixed(2)}", d=${(2 * (m.r || 0.5)).toFixed(2)})`); }
      // G-EMB-5: ningún modelo solapa a otro (propio, de otra unidad o enemigo) ni al transporte retirado
      const others = g.units.filter(x => x !== u && x.location === 'battlefield').flatMap(x => U.alive(x).filter(m => m.onBattlefield).map(circ));
      for (const m of placed) { const c = circ(m); if (others.some(o => gapC(c, o) < -0.05) || placed.some(m2 => m2 !== m && gapC(c, circ(m2)) < -0.05)) { viol('G-EMB-5', `${tag}: ${u.name} tiene un modelo solapado con otro`); break; } }
      // G-EMB-6 (conservación): los modelos que quedan = los que había - muertos por peligro - no colocables; los no colocables solo si no cabían
      if (placed.length > n0) viol('G-EMB-6', `${tag}: ${u.name} tiene más modelos tras desembarcar (${placed.length}) que antes (${n0})`);
      if (!dd && pat === 'none' && U.alive(u).length < n0 && crowd === 0) viol('G-EMB-6', `${tag}: ${u.name} perdió modelos sin tiradas de peligro fallidas y sin enemigos alrededor (${n0}→${U.alive(u).length})`);
      if (!dd && pat === 'none' && crowd === 0 && placed.length < n0) viol('G-EMB-6', `${tag}: ${u.name} con sitio de sobra no colocó a todos (${placed.length}/${n0})`);
      // G-EMB-7: con 1 herida por modelo (W1) las heridas mortales por peligro destruyen exactamente min(mortales, modelos)
      if (!dd && crowd === 0 && n0 <= 20 && u.models.every(m => m.prof.W === 1) && !(u.flags && u.flags.embHazardMod)) { const exp = Math.max(0, n0 - Math.min(mortal, n0)); if (placed.length !== exp && !msgs.some(x => /fnp|ignora|no pierde/i.test(x))) viol('G-EMB-7', `${tag}: ${u.name} (${n0} modelos W1) con ${fails} peligro(s) fallado(s) → ${mortal} mortal(es): esperadas ${exp} vivas, hay ${placed.length}`); }
      // G-EMB-8: sin enemigos a 6" ninguna peana queda enganchada (solo se permite enganchar si no cabe sin engancharse)
      if (crowd === 0 && placed.some(m => foes.some(f => U.alive(f).some(o => gapC(circ(m), circ(o)) <= 2)))) viol('G-EMB-8', `${tag}: modelos enganchados sin enemigos cerca`);
    }
    if (!msgs.some(x => /desembarco de emergencia/i.test(x))) viol('G-EMB-9', `${tag}: no se anunció el desembarco de emergencia al jugador`);
  }

  // G-OBJ: varios objetivos a la vez con empates múltiples (14.02: gana el nivel de control más alto; empate → nadie, salvo asegurado que se mantiene; OC 0 no cuenta)
  { const T = require('../terrain'); const pool = db.filter(u => !u.legends && u.slug && u.points && !(u.keywords || []).includes('AIRCRAFT'));
    for (let k = 0; k < Math.max(40, N / 2); k++) {
      const objs = []; const nO = 3 + Math.floor(rnd() * 3); for (let i = 0; i < nO; i++) objs.push({ id: 'o' + i, x: 10 + i * 9, y: 20 });
      const units = []; for (let i = 0; i < 2 + Math.floor(rnd() * 5); i++) { try { const u = R.makeUnit(db, pick(pool).name, { owner: i % 2 }); if (u.models.some(m => m.len || m.rot)) continue; const o = pick(objs), a = rnd() * 6.283, d = rnd() * 4.5; u.location = 'battlefield'; u.models.forEach((m, j) => { m.x = o.x + Math.cos(a) * d + (j % 5) * 1.1; m.y = o.y + Math.sin(a) * d + Math.floor(j / 5) * 1.1; m.onBattlefield = true; }); units.push(u); } catch (e) {} }
      const sc = { areas: [], objectives: objs, board: { w: 60, h: 44 } };
      if (rnd() < 0.5) { const o = pick(objs); o.secured = Math.floor(rnd() * 2); o.controller = o.secured; }
      for (const o of objs) {
        const lv = [0, 0]; for (const u of units) for (const m of U.alive(u)) { const oc = U.ocOf(m); if (oc == null || oc < 1) continue; const d = Math.hypot(m.x - o.x, m.y - o.y) - (m.r || 0.5) - 0.7874; if (d <= 3 + 1e-9) lv[u.owner] += oc; }
        const sec = o.secured; let want = lv[0] > lv[1] ? 0 : lv[1] > lv[0] ? 1 : (sec != null ? sec : null); let wantSec = sec; if (sec != null && lv[1 - sec] > lv[sec]) { wantSec = null; want = lv[0] > lv[1] ? 0 : 1; }
        T.updateControl(o, units, sc); seen.objetivos = (seen.objetivos || 0) + 1; if (lv[0] === lv[1] && lv[0] > 0) seen.empates = (seen.empates || 0) + 1;
        if (o.controller !== want) viol('G-OBJ-1', `objetivo ${o.id}: [${units.map(u=>u.name+'/'+u.owner+'/'+U.alive(u).length+'/r'+(u.models[0].r)+(u.models[0].len?'/len'+u.models[0].len:'')).join(', ')}]  niveles ${lv} asegurado=${sec} → controlador esperado ${want}, motor ${o.controller}`);
        if ((o.secured ?? null) !== (wantSec ?? null)) viol('G-OBJ-2', `objetivo ${o.id}: niveles ${lv} asegurado=${sec} → asegurado esperado ${wantSec}, motor ${o.secured}`);
      }
      const cnt = [0, 1].map(p => objs.filter(o => o.controller === p).length); if (cnt[0] + cnt[1] > objs.length) viol('G-OBJ-3', 'más objetivos controlados que objetivos');
    } }
  console.log(`Casos: ${JSON.stringify(seen)}`);
  if (!VIOL.size) console.log('OK (escenarios dirigidos: transporte destruido; sin violaciones)'); else { for (const [k, v] of VIOL) console.log(`${k}: ${v.n}\n   ` + v.ex.join('\n   ')); process.exit(1); }
})().catch(e => { console.error(e.stack); process.exit(2); });
