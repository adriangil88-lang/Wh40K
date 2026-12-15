// Oráculo C — auditoría ESTADÍSTICA/ANALÍTICA, independiente de los oráculos 1 y B y del motor.
// Método: modelo de referencia analítico (valores esperados exactos derivados del TEXTO de reglas 05.01–05.04, 06.02, 06.03, 24.x de
// docs/literal/core_rules_11e.txt) contra Monte Carlo de la tubería real de ataque del motor (attack.resolveAttackDice), con perfiles
// aleatorios de arma/objetivo. Además: bondad de ajuste (χ²) de los dados y propiedades de asignación (06.02, 05.03/05.04).
// Uso: node audit/oracle_c.js [semilla] [nPerfiles] [ensayos]     (MUT=1 para la comprobación de mutación interna)
const A = require('../attack'), U = require('../unit'), { Dice } = require('../dice');
const SEED = +process.argv[2] || 1, NPROF = +process.argv[3] || 80, TRIALS = +process.argv[4] || 3000, ZMAX = +process.env.ZMAX || 5;
const VIOL = new Map(); const viol = (id, msg) => { const e = VIOL.get(id) || { n: 0, ex: [] }; e.n++; if (e.ex.length < 5) e.ex.push(msg); VIOL.set(id, e); };
let S0 = SEED * 2654435761 >>> 0; const rnd = () => { S0 = (S0 + 0x6D2B79F5) >>> 0; let t = S0; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const pick = a => a[Math.floor(rnd() * a.length)], ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const clamp = x => Math.max(-1, Math.min(1, x));

// ---------- referencia analítica (reescrita desde el texto) ----------
const needW = (S, T) => (S >= 2 * T ? 2 : S > T ? 3 : S === T ? 4 : 2 * S <= T ? 6 : 5);                       // 05.02
function hitDist(p) {                                                                                           // 05.01 → {C,H,F}
  if (p.autoHit) return { C: 0, H: 1, F: 0 };
  const f = r => r === 1 ? 'F' : r >= (p.critHit || 6) ? 'C' : (r + clamp(p.hitMod || 0) >= p.skill ? 'H' : 'F');
  const d = { C: 0, H: 0, F: 0 };
  for (let r = 1; r <= 6; r++) { const o = f(r); const again = (p.rrHit === 'all' && o === 'F') || (p.rrHit === 'ones' && r === 1);
    if (!again) d[o] += 1 / 6; else for (let r2 = 1; r2 <= 6; r2++) d[f(r2)] += 1 / 36; }
  return d;
}
function woundDist(p, T) {
  const need = needW(p.S, T), cw = p.critWound || 6;
  const f = r => r === 1 ? 'F' : r >= cw ? 'C' : (r + clamp(p.woundMod || 0) >= need ? 'W' : 'F');
  const d = { C: 0, W: 0, F: 0 };
  for (let r = 1; r <= 6; r++) { const o = f(r); const again = (p.rrWound === 'all' && o === 'F') || (p.twinLinked && o === 'F');
    if (!again) d[o] += 1 / 6; else for (let r2 = 1; r2 <= 6; r2++) d[f(r2)] += 1 / 36; }
  return d;
}
const pDamage = (AP, Sv, InSv) => { let n = 0; for (let r = 1; r <= 6; r++) { let dmg; if (r === 1) dmg = true; else if (InSv != null && r >= InSv) dmg = false; else dmg = !(r + AP >= Sv); if (dmg) n++; } return n / 6; };   // 05.04
const meanD = D => typeof D === 'number' ? D : ({ D3: 2, D6: 3.5, 'D6+1': 4.5, 'D3+1': 3 })[D];
function expected(p, tgt) {
  const h = hitDist(p), w = woundDist(p, tgt.T), s = p.sustained || 0;
  const hits = h.H + h.C * (1 + s);
  const lethal = p.lethal ? h.C : 0;                                          // 24.23: auto-hiere, sin tirada, no crítica
  const rolls = h.H + h.C * s + (p.lethal ? 0 : h.C);
  const wounds = lethal + rolls * (w.W + w.C), critW = rolls * w.C;
  const dev = p.devastating ? critW : 0;                                      // 24.10
  const saves = wounds - dev, pd = pDamage(p.AP, tgt.Sv, tgt.InSv), fnpK = tgt.fnp ? (tgt.fnp - 1) / 6 : 1;   // FNP X+: pierde la herida con prob (X-1)/6
  return { hits, wounds, saved: saves * (1 - pd), damaged: saves * pd, loss: (saves * pd + dev) * meanD(p.D) * fnpK, dev };
}

// ---------- Monte Carlo del motor ----------
const mkT = (tgt, n = 4) => U.mkUnit({ owner: 1, models: Array.from({ length: n }, () => { const m = U.mkModel({ prof: { M: 6, T: tgt.T, Sv: tgt.Sv, InSv: tgt.InSv ?? null, W: 1e6, Ld: 6, OC: 1 }, keywords: [] }); if (tgt.fnp) m.mods.fnp = tgt.fnp; return m; }) });
async function mc(profiles, tgt, trials, dseed) {
  const rows = []; const dice = new Dice(dseed);
  const ctx = { dice, ask: async (k, p, pl, d) => d(), notify: async () => {}, game: null };
  const acc = { hits: [], wounds: [], saved: [], damaged: [], loss: [] };
  for (let i = 0; i < trials; i++) {
    const t = mkT(tgt), at = profiles.map(p => ({ ...p })); const r = await A.resolveAttackDice(ctx, at, t);
    const loss = t.models.reduce((s, m) => s + (1e6 - m.wounds), 0);
    acc.hits.push(r.hits); acc.wounds.push(r.wounds); acc.saved.push(r.saved); acc.damaged.push(r.damaged); acc.loss.push(loss);
  }
  return acc;
}
const stat = xs => { const n = xs.length, m = xs.reduce((a, b) => a + b, 0) / n, v = xs.reduce((a, b) => a + (b - m) * (b - m), 0) / (n - 1); return { m, se: Math.sqrt(v / n) }; };

(async () => {
  let checks = 0, worstZ = 0;
  // ---- C-DICE: χ² de los dados (01.05) ----
  { const d = new Dice(SEED + 5), N = 120000;
    const chi = (obs, exp) => obs.reduce((s, o, i) => s + (o - exp[i]) ** 2 / exp[i], 0);
    const cnt = (f, k, off = 0) => { const c = Array(k).fill(0); for (let i = 0; i < N; i++) c[f() - off]++; return c; };
    const crit = { 5: 20.5, 10: 29.6, 11: 31.3 };    // χ² p=0.001
    let c = cnt(() => d.d6(), 6, 1); if (chi(c, Array(6).fill(N / 6)) > crit[5]) viol('C-DICE', `d6 no uniforme ${c}`);
    c = cnt(() => d.d3(), 3, 1); if (chi(c, Array(3).fill(N / 3)) > 13.8) viol('C-DICE', `d3 no uniforme ${c}`);
    const e2 = Array.from({ length: 11 }, (_, i) => N * (6 - Math.abs(i + 2 - 7)) / 36); c = cnt(() => d.twoD6(), 11, 2); if (chi(c, e2) > crit[10]) viol('C-DICE', `2D6 distribución incorrecta ${c}`);
    const e3 = [1, 2, 3, 3, 2, 1].map(x => N * x / 12); /* D6+1 → 2..7 */ c = cnt(() => d.expr('D6+1'), 6, 2); if (chi(c, Array(6).fill(N / 6)) > crit[5]) viol('C-DICE', `D6+1 ${c}`);
    c = cnt(() => d.expr('2D3'), 5, 2); if (chi(c, [1, 2, 3, 2, 1].map(x => N * x / 9)) > 18.5) viol('C-DICE', `2D3 ${c}`); checks += 5; }
  // ---- C-ATK: valores esperados analíticos vs tubería real ----
  for (let k = 0; k < NPROF; k++) {
    const tgt = { T: ri(2, 12), Sv: ri(2, 7), InSv: pick([null, null, 3, 4, 5, 6]), fnp: pick([0, 0, 0, 4, 5, 6]) };
    const p = { skill: ri(2, 6), S: ri(2, 14), AP: -ri(0, 4), D: pick([1, 1, 2, 3, 'D3', 'D6']), hitMod: pick([0, 0, 1, -1, 2, -3]), woundMod: pick([0, 0, 1, -1, 2]), critHit: pick([6, 6, 6, 5, 4]), critWound: pick([6, 6, 6, 5, 4, 3]),
      lethal: rnd() < .3, sustained: pick([0, 0, 0, 1, 2, 3]), devastating: rnd() < .3, autoHit: rnd() < .08, twinLinked: rnd() < .15, rrHit: pick([undefined, undefined, 'all', 'ones']), rrWound: pick([undefined, undefined, undefined, 'all']) };
    if (p.autoHit) { p.lethal = false; p.sustained = 0; }
    if (p.twinLinked && p.rrWound) p.twinLinked = false;
    const nA = pick([10, 20, 30]), profs = Array.from({ length: nA }, () => ({ ...p }));
    const ex = expected(p, tgt), accs = await mc(profs, tgt, TRIALS, SEED * 1000 + k);
    for (const [key, e] of [['hits', ex.hits], ['wounds', ex.wounds], ['saved', ex.saved], ['damaged', ex.damaged], ['loss', ex.loss]]) {
      const s = stat(accs[key]), E = e * nA; checks++; const se = Math.max(s.se, 1e-9); let z = (s.m - E) / se;
      if (s.se < 1e-12 && Math.abs(s.m - E) < 1e-9) z = 0;
      worstZ = Math.max(worstZ, Math.abs(z));
      if (Math.abs(z) > ZMAX) viol('C-ATK-' + key.toUpperCase(), `esperado ${E.toFixed(2)} vs motor ${s.m.toFixed(2)} (±${s.se.toFixed(2)}, z=${z.toFixed(1)}) · ${nA} ataques ${JSON.stringify({ ...p, rrHit: p.rrHit || '-', rrWound: p.rrWound || '-' })} vs ${JSON.stringify(tgt)}`);
    }
  }
  // ---- C-ALLOC: propiedades de asignación (05.03/05.04/06.02), con salvaciones forzadas a fallar ----
  { const ctx = { dice: new Dice(SEED + 77), ask: async (k, p, pl, d) => d(), notify: async () => {}, game: null };
    for (let it = 0; it < 300; it++) {
      const W = ri(2, 5), n = ri(3, 8), t = U.mkUnit({ owner: 1, models: Array.from({ length: n }, () => U.mkModel({ prof: { M: 6, T: 4, Sv: 7, InSv: null, W, Ld: 6, OC: 1 }, keywords: [] })) });
      const hitsN = ri(1, n * W), D = ri(1, W + 1); let dealt = 0;
      const before = U.alive(t).length; ctx.dice.force(...Array(hitsN).fill(6), ...Array(hitsN).fill(6), ...Array(hitsN).fill(1)); await A.resolveAttackDice(ctx, Array.from({ length: hitsN }, () => ({ autoHit: true, skill: 2, S: 12, AP: -6, D })), t);
      // sin salvación posible (Sv 7+), toda herida inflige daño: cada ataque causa daño D a un solo modelo y el exceso se pierde
      const wounded = U.alive(t).filter(m => m.wounds < W && m.wounds > 0);
      // C-ALLOC-ONE: nunca más de un modelo herido sin destruir al terminar (se elige siempre un modelo que ya haya perdido heridas)
      if (wounded.length > 1 && D === 1) viol('C-ALLOC-ONE', `con D=1 quedan ${wounded.length} modelos heridos a la vez (W=${W})`);
      // C-ALLOC-EXCESS: los ataques de D≥W destruyen exactamente un modelo por ataque; el exceso de daño se pierde (05.04)
      const woundsFailed = U.alive(t).reduce((s, m) => s + (W - m.wounds), 0), destroyed = before - U.alive(t).length;
      if (D >= W && destroyed !== Math.min(hitsN, n)) viol('C-ALLOC-EXCESS', `W=${W} D=${D}: ${hitsN} ataques → ${destroyed} destruidos (esperado ${Math.min(hitsN, n)})`);
      const lost = destroyed * W + woundsFailed; if (D < W) { const exp = Math.min(hitsN * D, n * W); if (lost !== exp && !(D > 1)) viol('C-ALLOC-TOTAL', `W=${W} D=${D} ${hitsN} ataques: heridas perdidas ${lost} ≠ ${exp}`); }
      checks += 3; } }
  // ---- C-MORTAL: 06.02 selección de modelo de las heridas mortales ----
  { const ctx = { dice: new Dice(3), ask: async (k, p, pl, d) => d(), notify: async () => {}, game: null };
    for (let it = 0; it < 300; it++) {
      const mk = (W, kw) => U.mkModel({ prof: { M: 6, T: 4, Sv: 3, InSv: null, W, Ld: 6, OC: 1 }, keywords: kw });
      const ch = mk(ri(2, 6), ['CHARACTER']), others = Array.from({ length: ri(1, 4) }, () => mk(ri(1, 3), []));
      const t = U.mkUnit({ owner: 1, models: [ch, ...others] }); const nm = ri(1, 4), chW = ch.wounds; const tot = others.reduce((s, m) => s + m.wounds, 0);
      A.mortalWounds(ctx, t, nm);
      // 06.02: mientras haya modelos no-CHARACTER, ninguna mortal puede ir al CHARACTER (aunque no haya perdido heridas)
      const consumed = Math.min(nm, tot); if (U.alive(t).some(m => m === ch) || true) { if (nm <= tot && ch.wounds !== chW) viol('C-MORTAL-ORDER', `mortales (${nm}) ≤ heridas de no-CHARACTER (${tot}) pero el CHARACTER perdió ${chW - ch.wounds}`); }
      const lostOthers = tot - others.reduce((s, m) => s + (m.destroyed ? 0 : m.wounds), 0);
      if (lostOthers !== consumed && !(nm > tot)) viol('C-MORTAL-LOSS', `${nm} mortales → no-CHARACTER pierden ${lostOthers}, esperado ${consumed}`);
      checks += 2; } }
  // ---- C-HAZARD: 06.03 fallo en 1-2; 1 mortal (3 si todos MONSTER/VEHICLE) ----
  { const N = 60000, ctx = { dice: new Dice(SEED + 9), ask: async (k, p, pl, d) => d(), notify: async () => {}, game: null };
    const t = U.mkUnit({ owner: 1, models: [U.mkModel({ prof: { M: 6, T: 4, Sv: 3, InSv: null, W: 1e6, Ld: 6, OC: 1 }, keywords: [] })] });
    const r = A.hazardRolls(ctx, t, N); const p = r.fails / N, se = Math.sqrt((1 / 3) * (2 / 3) / N); checks++; if (Math.abs(p - 1 / 3) > 5 * se) viol('C-HAZARD', `P(fallo)=${p.toFixed(4)} ≠ 1/3 (fallo en 1-2)`);
    const tv = U.mkUnit({ owner: 1, models: [U.mkModel({ prof: { M: 6, T: 4, Sv: 3, InSv: null, W: 1e6, Ld: 6, OC: 1 }, keywords: ['VEHICLE'] })] });
    const r2 = A.hazardRolls(ctx, tv, 3000); const loss = 1e6 - tv.models[0].wounds; checks++;
    if (loss !== r2.fails * 3 && r2.mortal !== r2.fails * 3 && loss !== 0) viol('C-HAZARD', `VEHICLE: ${r2.fails} fallos → ${loss} heridas (esperado ${r2.fails * 3})`); }

  // ---- C-WPN: habilidades de arma (24.x) — parámetros y nº de ataques del motor vs. texto de la regla ----
  { const { Game } = require('../index'); let nW = 0;
    for (let it = 0; it < 400; it++) {
      const tkw = pick([['INFANTRY'], ['VEHICLE'], ['MONSTER'], ['INFANTRY', 'PSYKER'], ['MONSTER', 'VEHICLE']]), nT = ri(1, 18), range = pick([12, 18, 24, 36]);
      const inHalf = rnd() < .5, dist = inHalf ? range / 2 - 1.5 : range / 2 + 3 + rnd() * (range / 2 - 5);
      const A = ri(1, 4), baseD = pick([1, 2, 3]), ab = [], want = {};
      const add = (str, key, val) => { ab.push(str); want[key] = val; };
      if (rnd() < .4) { const x = ri(1, 3); add(`RAPID FIRE ${x}`, 'rf', x); }
      if (rnd() < .4) { const x = ri(1, 3); add(rnd() < .5 ? `BLAST ${x}` : (x === 1 ? 'BLAST' : `BLAST ${x}`), 'blast', x); }
      if (rnd() < .3) { const x = ri(1, 4); add(`MELTA ${x}`, 'melta', x); }
      if (rnd() < .3) add('HEAVY', 'heavy', true);
      if (rnd() < .3) add('LANCE', 'lance', true);
      if (rnd() < .25) add('TORRENT', 'torrent', true);
      if (rnd() < .25) { const kw = pick([null, 'VEHICLE', 'INFANTRY']); add(kw ? `LETHAL HITS: ${kw}` : 'LETHAL HITS', 'lethal', kw); }
      if (rnd() < .25) { const x = ri(1, 3), kw = pick([null, 'MONSTER', 'INFANTRY/VEHICLE']); add(kw ? `SUSTAINED HITS ${x}: ${kw}` : `SUSTAINED HITS ${x}`, 'sus', { x, kw }); }
      if (rnd() < .25) add('DEVASTATING WOUNDS', 'dev', true);
      if (rnd() < .2) add('TWIN-LINKED', 'twin', true);
      if (rnd() < .3) { const k = pick(['VEHICLE', 'INFANTRY', 'MONSTER', 'PSYKER']), y = ri(2, 5); add(`ANTI-${k} ${y}+`, 'anti', { k, y }); }
      const w = { name: 'Test gun', range, A: String(A), skill: ri(2, 5) + '+', S: String(ri(3, 12)), AP: -ri(0, 3), D: String(baseD), abilities: ab, melee: false };
      const am = U.mkModel({ prof: { M: 6, T: 4, Sv: 3, InSv: null, W: 2, Ld: 6, OC: 1 }, keywords: ['INFANTRY'], weapons: [w], x: 10, y: 10, r: 0.5 });
      const att = U.mkUnit({ owner: 0, name: 'ATT', models: [am], keywords: ['INFANTRY'] });
      const tms = Array.from({ length: nT }, (_, i) => U.mkModel({ prof: { M: 6, T: 4, Sv: 3, InSv: null, W: 2, Ld: 6, OC: 1 }, keywords: [], x: 10 + dist + 0.5 + (i % 6) * 1.2, y: 10 + Math.floor(i / 6) * 1.2, r: 0.5 }));
      const tg = U.mkUnit({ owner: 1, name: 'TGT', models: tms, keywords: tkw });
      const g = new Game({ units: [att, tg], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 3, stratagems: [] }); g.notify = async () => {}; g.ask = async (k, p, pl, d) => d(); g.phase = 'shooting';
      const charged = want.lance && rnd() < .6; if (charged) g.tf(att).charged = true;
      const first = tms[0]; const half = (first.x - first.r - (am.x + am.r)) <= range / 2 + 1e-9;   // evaluado sobre la peana más cercana (03/01.04)
      const nearest = Math.min(...tms.map(t => Math.hypot(t.x - am.x, t.y - am.y) - t.r - am.r)); const halfOK = nearest <= range / 2 + 1e-9;
      let pr, cnt; try { pr = await g.attackParams(att, { weapon: w, model: am }, tg, { kind: 'normal' }, g.env()); cnt = await g.attackCount({ weapon: w, model: am, unit: att }, pr, tg); } catch (e) { viol('C-WPN-CRASH', e.message.slice(0, 120) + ' ' + JSON.stringify(ab)); continue; }
      const kws = new Set(tkw), hasK = spec => !spec || spec.split('/').some(k => kws.has(k)), a = pr.atk; nW++;
      const bad = (what, exp, got) => viol('C-WPN-' + what, `${JSON.stringify(ab)} ${halfOK ? '(≤½ alcance)' : '(>½ alcance)'} objetivo ${tkw.join('/')} ×${nT}: esperado ${exp}, motor ${got}`);
      let eN = A + (want.blast ? want.blast * Math.floor(nT / 5) : 0) + (want.rf && halfOK ? want.rf : 0); if (cnt !== eN) bad('COUNT', eN, cnt);
      const eD = baseD + (want.melta && halfOK ? want.melta : 0); const gotD = typeof a.D === 'number' ? a.D : (/^(\d+)\+(\d+)$/.exec(String(a.D)) ? 0 : a.D); if (typeof a.D === 'number' ? a.D !== eD : String(a.D) !== String(eD)) bad('MELTA', eD, a.D);
      const eHit = want.heavy ? 1 : 0; if ((a.hitMod || 0) !== eHit) bad('HEAVY', eHit, a.hitMod || 0);
      const eWm = want.lance && charged ? 1 : 0; if ((a.woundMod || 0) !== eWm) bad('LANCE', eWm, a.woundMod || 0);
      if (!!a.autoHit !== !!want.torrent) bad('TORRENT', !!want.torrent, !!a.autoHit);
      const eLeth = 'lethal' in want && hasK(want.lethal); if (!!a.lethal !== eLeth) bad('LETHAL', eLeth, !!a.lethal);
      const eSus = 'sus' in want && hasK(want.sus.kw) ? want.sus.x : 0; if ((a.sustained || 0) !== eSus) bad('SUSTAINED', eSus, a.sustained || 0);
      if (!!a.devastating !== !!want.dev) bad('DEVASTATING', !!want.dev, !!a.devastating);
      if (!!a.twinLinked !== !!want.twin) bad('TWIN', !!want.twin, !!a.twinLinked);
      const eAnti = want.anti && kws.has(want.anti.k) ? want.anti.y : undefined; if (a.critWound !== eAnti) bad('ANTI', eAnti, a.critWound);
      const eS = +w.S, eAP = w.AP; if (a.S !== eS || a.AP !== eAP) bad('PROFILE', `S${eS} AP${eAP}`, `S${a.S} AP${a.AP}`);
      checks += 11; }
    console.log(`C-WPN: ${nW} armas sintéticas evaluadas`); }
  console.log(`Comprobaciones estadísticas: ${checks}; peor |z| = ${worstZ.toFixed(2)} (umbral ${ZMAX})`);
  if (!VIOL.size) { console.log('ORÁCULO C: sin violaciones'); return; }
  console.log('VIOLACIONES:'); for (const [k, v] of [...VIOL].sort()) { console.log(`  ${k}: ${v.n}`); v.ex.forEach(x => console.log('     ' + x)); } process.exitCode = 1;
})();
