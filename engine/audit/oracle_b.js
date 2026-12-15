// Oráculo B (independiente del oráculo 1 y del motor) — WH40K 11e.
// Método distinto: invariantes de ESTADO por instantáneas (no recalcula tiradas) + comprobación metamórfica de determinismo.
// Fuente: docs/literal/core_rules_11e.txt (reglas base 11e v1.7). Solo lee posiciones/estado/eventos; geometría y definiciones reescritas aquí.
// Uso: node audit/oracle_b.js <partidas> <semilla> [facA facB]   (ROUNDS=n, PTS=n, DET=0 para omitir el bloque de determinismo)
const W = require('../index'), R = require('../roster'), N = require('../net'), { AI } = require('../ai');
const D = require('../../app/www/data/board_layouts.json'), db = R.loadDB();
const GAMES = +process.argv[2] || 4, SEED0 = +process.argv[3] || 1, ROUNDS = +process.env.ROUNDS || 3, LIMIT = +process.env.PTS || 600, FA = process.argv[4], FB = process.argv[5];
const VIOL = new Map(), CNT = {}; let cur = 0;
const bump = k => { CNT[k] = (CNT[k] || 0) + 1; };
const viol = (id, msg) => { const e = VIOL.get(id) || { n: 0, ex: [] }; e.n++; if (e.ex.length < 4) e.ex.push(`g${cur}: ${msg}`); VIOL.set(id, e); };
const hd = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) - (a.r || 0) - (b.r || 0);
const kwOf = u => new Set([...(u.keywords || []), ...u.models.flatMap(m => m.keywords || [])].map(k => String(k).toUpperCase()));
const alive = u => u.models.filter(m => !m.destroyed && m.wounds > 0);
const onBF = u => alive(u).filter(m => m.onBattlefield !== false);
const circ = m => !m.len && !m.hull && m.r > 0;

const rng0 = s => () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
const FACS = ['space-marines', 'adeptus-custodes', 'chaos-space-marines', 'death-guard', 'thousand-sons', 'world-eaters', 'necrons', 'orks', 'tyranids', 'aeldari', 'astra-militarum', 'tau-empire', 'adepta-sororitas', 'drukhari', 'genestealer-cults', 'leagues-of-votann'];
const FNAME = { 'tau-empire': 'T’au Empire' };
const title = s => FNAME[s] || s.split('-').map(w => w[0].toUpperCase() + w.slice(1)).join(' ');
function army(slug, rng) {
  const pool = db.filter(u => u.slug === slug && !u.legends && u.points && !(u.keywords || []).some(k => /^(aircraft|fortification)$/i.test(k)));
  const out = []; let pts = 0, tries = 0; const seen = {};
  while (pts < LIMIT * 0.85 && tries++ < 400 && pool.length) {
    const u = pool[Math.floor(rng() * pool.length)]; if (!u || u.role === 'LEADER' || (seen[u.name] || 0) >= 2) continue;
    let sz, c; try { sz = R.sizeRange(u); c = R.unitCost(u, sz.min, (seen[u.name] || 0) + 1); } catch (e) { continue; }
    if (!c || pts + c > LIMIT) continue; seen[u.name] = (seen[u.name] || 0) + 1; pts += c; out.push({ name: u.name, count: sz.min });
  }
  return { list: out };
}
const dets11 = N.detachmentList('11e');

async function oneGame(seed, check) {
  const rng = rng0(seed * 104729 + 7), slugs = [FA || FACS[Math.floor(rng() * FACS.length)], FB || FACS[Math.floor(rng() * FACS.length)]];
  const arm = slugs.map(s => army(s, rng)); if (arm.some(a => a.list.length < 2)) return null;
  const dsel = slugs.map(s => { const c = dets11.filter(d => d.faction === title(s)); return c.length ? [c[Math.floor(rng() * c.length)]] : []; });
  const lay = Object.keys(D)[(seed * 3) % Object.keys(D).length];
  const init = N.makeInit({ lists: arm.map(a => a.list), layout: lay, seed, first: (seed >> 1) % 2, maxRounds: ROUNDS, dets: dsel, edition: '11e' });
  const ais = [new AI(0, {}, { rng }), new AI(1, {}, { rng })];
  const g = N.createGame(init, { W, db, D, ask: null, notify: null }); const hs = ais.map(a => a.handler(g));
  g.askFn = async (k, p, pl, d) => hs[p](k, p, pl, d);
  g.showTables = false; g.pointsLimit = [LIMIT, LIMIT];
  if (check) instrument(g);
  ais.forEach(a => a.startBattle && a.startBattle(g));
  await g.setupBattle(0); await g.playBattle();
  const sig = JSON.stringify({ r: g.round, vp: g.mission ? g.mission.vp : null, cp: g.players.map(p => p.cp), a: g.units.map(u => alive(u).map(m => m.wounds).join('.')).join('|') });
  return { sig, slugs };
}

function instrument(g) {
  const start = new Map(), prevOv = new Set(); let lastMove = null;
  g.on('unitMoved', async (gg, u, type) => { lastMove = `${u.name}/${type}`; if (kwOf(u).has('AIRCRAFT')) return;   // B-OVERLAP-MOVE: tras cada movimiento, sus modelos no solapan con ninguno
    for (const m of onBF(u)) { if (!circ(m)) continue; for (const e of gg.units) { if (e.location !== 'battlefield' || kwOf(e).has('AIRCRAFT')) continue; for (const o of onBF(e)) if (o !== m && circ(o) && Math.abs((m.z || 0) - (o.z || 0)) <= 3 && hd(m, o) < -0.15) { viol('B-OVERLAP-MOVE', `${u.name} (${type}) acaba solapada ${(-hd(m, o)).toFixed(2)}" con ${e.name}`); return; } } } });                       // 01.02.01 starting strength: modelos al inicio de la primera ronda
  const live = u => alive(u).length;
  g.on('startOfRound', async gg => { if (gg.round === 1) for (const u of gg.units) start.set(u, { n: live(u), w: u.models.length === 1 ? u.models[0].prof && u.models[0].prof.W : null }); });
  // ---- B-OVERLAP / B-BOARD: instantánea al final de cada fase ----
  g.on('endOfPhase', async (gg, ph) => {
    const bw = (gg.scenario.board || {}).w, bh = (gg.scenario.board || {}).h;
    const ms = []; for (const u of gg.units) if (u.location === 'battlefield' && !kwOf(u).has('AIRCRAFT')) for (const m of onBF(u)) if (circ(m)) ms.push([u, m]);
    bump('snap');
    const nowOv = new Set();
    for (let i = 0; i < ms.length; i++) { const [u, m] = ms[i];
      if (bw && (m.x < -0.01 || m.y < -0.01 || m.x > bw + 0.01 || m.y > bh + 0.01)) viol('B-BOARD', `${u.name} fuera del tablero (${m.x.toFixed(1)},${m.y.toFixed(1)}) fase ${ph}`);
      for (let j = i + 1; j < ms.length; j++) { const [v, o] = ms[j]; if (Math.abs((m.z || 0) - (o.z || 0)) > 3) continue;
        if (hd(m, o) < -0.15) { const k = m.id + '|' + o.id; nowOv.add(k); if (!prevOv.has(k)) viol(u === v ? 'B-OVERLAP-SELF' : 'B-OVERLAP', `${u.name}${u === v ? '' : ' y ' + v.name} solapan ${(-hd(m, o)).toFixed(2)}" (r ${m.r.toFixed(2)}/${o.r.toFixed(2)}, centros ${Math.hypot(m.x - o.x, m.y - o.y).toFixed(2)}) nuevo en fase ${ph}; último mov: ${lastMove}`); } } }
    prevOv.clear(); nowOv.forEach(k => prevOv.add(k));
    // ---- B-WOUNDS / B-GHOST: integridad de heridas y modelos ----
    for (const u of gg.units) for (const m of u.models) {
      const Wm = m.prof && m.prof.W; if (Wm != null && m.wounds > Wm + 1e-9 && !m.tempWounds) viol('B-WOUNDS', `${u.name}: heridas ${m.wounds} > W ${Wm}`);
      if (m.wounds <= 0 && !m.destroyed && !m.pendingRemoval) viol('B-GHOST', `${u.name}: modelo con ${m.wounds} heridas no destruido tras fase ${ph}`);
      if (m.destroyed && m.onBattlefield !== false && !m.lingering) viol('B-GHOST', `${u.name}: modelo destruido sigue en el campo tras fase ${ph}; loc=${u.location} w=${m.wounds} pend=${m.pendingRemoval} ling=${m.lingering} silent=${m.silent} ronda=${gg.round} destroyedAt=${m.destroyedAt || ''} flags=${Object.keys(u.flags || {}).slice(0, 12).join(',')}`); }
    for (const u of gg.units) { if (u.location === 'battlefield' && !live(u) && !(u.components && u.components.some(c => live(c.unit)))) viol('B-UNIT', `${u.name} sin modelos sigue en el campo`);
      const s = start.get(u); if (s && live(u) > s.n && !u.revived && !/\bsplit\b|add (?:one|two|\d+|d\d)[^.]{0,60}models?|return(?:s|ed)? (?:one|d\d|\d+)?[^.]{0,40}model|revive|resurrect/i.test(JSON.stringify(u.sheet && u.sheet.rules || '') + JSON.stringify(u.abilities || '') + JSON.stringify(u.flags && u.flags.addsModels || ''))) viol('B-GROW', `${u.name}: ${live(u)} modelos > fuerza inicial ${s.n}`); }
  });
  // ---- B-SHOCK: 08.03 el jugador activo hace UNA tirada por cada unidad battle-shocked o a ≤ mitad de fuerza ----
  let cmd = null;
  g.on('gainCoreCP', async (gg, p) => {   // 08.03: el paso de battle-shock empieza justo tras ganar Core CP
    cmd = { p, need: new Map(), passed: new Set(), failed: new Set() };
    for (const u of gg.units) { if (u.owner !== p || u.location !== 'battlefield' || !live(u)) continue; const s = start.get(u); if (!s) continue;
      let half;
      if (s.n === 1) { const m = alive(u)[0], Wm = m && m.prof && m.prof.W; half = m && Wm != null && m.wounds <= Wm / 2; }     // 01.02.01: 1 modelo → sus heridas restantes
      else half = live(u) <= s.n / 2;
      if (u.battleShocked || half) cmd.need.set(u, { wasShocked: !!u.battleShocked, half }); } });
  g.on('battleShockPassed', async (gg, u) => { if (cmd) cmd.passed.add(u); });
  g.on('battleShockFailed', async (gg, u) => { if (cmd) cmd.failed.add(u); });
  g.on('endOfPhase', async (gg, ph) => { if (ph !== 'command' || !cmd) return; const c = cmd; cmd = null;
    for (const [u, n] of c.need) { bump('shock:need'); if (!live(u)) continue; if (!c.passed.has(u) && !c.failed.has(u)) { if (!(u.flags && (u.flags.noBattleShock || u.flags.battleShockImmune)) && !kwOf(u).has('LONE OPERATIVE-')) viol('B-SHOCK', `${u.name}: ${n.wasShocked ? 'battle-shocked' : 'a mitad de fuerza'} sin tirada de battle-shock en la fase de Mando; start=${JSON.stringify(start.get(u))} vivos=${live(u)} heridas=${alive(u).map(m => m.wounds + '/' + (m.prof && m.prof.W)).join(',')} loc=${u.location} comps=${(u.components || []).length} atOrBelowHalf=${require('../unit').atOrBelowHalf(u)}`);}
      if (c.passed.has(u) && !c.failed.has(u) && u.battleShocked && n.wasShocked) viol('B-SHOCK-CLEAR', `${u.name} superó la tirada pero sigue battle-shocked`);
      if (c.failed.has(u) && !u.battleShocked) viol('B-SHOCK-FAIL', `${u.name} falló la tirada pero no está battle-shocked`); }
    for (const u of c.passed) if (!c.need.has(u)) bump('shock:extra');   // tiradas por otras reglas (informativo)
    for (const u of gg.units) if (u.owner === c.p && u.battleShocked && !c.failed.has(u) && !c.need.has(u) && u.location === 'battlefield') bump('shock:shockedOutsideStep'); });
  // ---- B-CP: 08.02 ambos jugadores ganan 1 CP Core por turno; PC nunca negativos ----
  { let snap = null; g.on('startOfCommand', async gg => { snap = gg.players.map(p => p.cp); });
    g.on('gainCoreCP', async gg => { bump('cp:gain'); if (snap) for (let i = 0; i < 2; i++) if (Math.abs(gg.players[i].cp - (snap[i] + 1)) > 1e-9) viol('B-CP-GAIN', `J${i + 1}: PC ${snap[i]}→${gg.players[i].cp} al ganar Core CP (debía ser +1 exacto)`); snap = null; });
    g.on('endOfPhase', async gg => { for (let i = 0; i < 2; i++) if (gg.players[i].cp < 0) viol('B-CP', `J${i + 1} PC=${gg.players[i].cp}`); }); }
  // ---- B-SHOOT / B-FIGHT: una selección por unidad y fase; legalidad de selección ----
  { let shot = new Set(), fought = new Set();
    g.on('startOfPhase', async () => { shot = new Set(); fought = new Set(); });
    g.on('unitSelectedToShoot', async (gg, u, p) => { bump('shoot:sel'); const fl = u.flags || {}, tf = gg.tf(u);
      if (shot.has(u)) viol('B-SHOOT-ONCE', `${u.name} seleccionada dos veces para disparar en la misma fase`); shot.add(u);
      if (u.battleShocked && false) viol('B-SHOOT', ''); if (u.location !== 'battlefield') viol('B-SHOOT', `${u.name} dispara fuera del campo (${u.location})`);
      if (tf.fellBack && !(fl.elig || []).some(o => /shoot/.test(o.do) && o.after === 'fellback') && !Object.keys(fl).some(k => /shoot|fall/i.test(k)) && !kwOf(u).has('TITANIC') && !/shoot/i.test(JSON.stringify(u.abilities || '')) ) viol('B-SHOOT-FB', `${u.name} dispara tras Fall Back; flags=${Object.keys(fl).join(',')}; efectos=${(gg.activeEffects || []).filter(e => e.target === u && !e.ended).map(e => e.stratagem).join(';')}`); });
    g.on('unitSelectedToFight', async (gg, u, p) => { bump('fight:sel'); if (fought.has(u)) viol('B-FIGHT-ONCE', `${u.name} seleccionada dos veces para combatir en la fase`); fought.add(u);
      const eng = gg.engagedWith ? gg.engagedWith(u).length > 0 : true, tf = gg.tf(u); if (!eng && !tf.charged && !(gg.pf && gg.pf(u).engagedAtStart) && !(u.flags && Object.keys(u.flags).some(k => /fight/i.test(k)))) viol('B-FIGHT-ELIG', `${u.name} combate sin estar enzarzada ni haber cargado`); }); }
  // ---- B-ARRIVE: 20.04 ingreso: >8" de todo enemigo (peanas) y a ≤6" de un borde ----
  g.on('unitSetUp', async (gg, u, p) => { bump('setup'); lastMove = `${u.name}/setUp`; if (kwOf(u).has('AIRCRAFT')) return; for (const m of onBF(u)) { if (!circ(m)) continue; for (const e of gg.units) { if (e.location !== 'battlefield' || kwOf(e).has('AIRCRAFT')) continue; for (const o of onBF(e)) if (o !== m && circ(o) && Math.abs((m.z || 0) - (o.z || 0)) <= 3 && hd(m, o) < -0.15) { viol('B-OVERLAP-SETUP', `${u.name} (set up) solapa ${(-hd(m, o)).toFixed(2)}" con ${e.name}`); return; } } } });
  g.on('beforeIngress', async (gg, u) => { u.__ing = gg.round; });
  g.on('unitMoved', async (gg, u, type) => { if (type !== 'ingress') return; bump('ingress'); const bw = gg.scenario.board.w, bh = gg.scenario.board.h;
    for (const m of onBF(u)) { if (!circ(m)) continue; const edge = Math.min(m.x - m.r, m.y - m.r, bw - m.x - m.r, bh - m.y - m.r);
      if (edge > 6 + 0.01 && !u.flags.ingressAnywhere) { viol('B-INGRESS-EDGE', `${u.name} ingresa a ${edge.toFixed(1)}" del borde (>6")`); break; } }
    for (const e of gg.units) if (e.owner !== u.owner && e.location === 'battlefield') for (const o of onBF(e)) for (const m of onBF(u)) if (circ(o) && circ(m) && hd(m, o) <= 8 - 0.01) { viol('B-INGRESS-ENEMY', `${u.name} ingresa a ${hd(m, o).toFixed(1)}" de ${e.name} (≤8")`); return; } });
  // ---- B-REACH: ronda de ingreso (20.04) — «solo a partir de la segunda ronda» ----
  g.on('unitMoved', async (gg, u, type) => { if (type === 'ingress' && gg.round < 2 && !(u.flags && Object.keys(u.flags).some(k => /ingress|round|reserve/i.test(k)))) viol('B-INGRESS-ROUND', `${u.name} ingresa en la ronda ${gg.round}`); });
}

(async () => {
  const sigs = [], done = [];
  for (let i = 0; i < GAMES; i++) { cur = SEED0 + i; const t0 = Date.now(); let r; try { r = await oneGame(cur, true); } catch (e) { viol('B-CRASH', (e.stack || e.message).split('\n').slice(0, 6).join(' | ').slice(0, 700)); continue; }
    if (r) { done.push(cur); sigs.push(r.sig); } console.log(`g${cur} ${r ? r.slugs.join(' vs ') : 'omitida'} ${((Date.now() - t0) / 1000).toFixed(1)}s`); }
  // ---- B-DETERM: metamórfico — misma semilla, mismo resultado (sin instrumentar la 2.ª vez) ----
  if (process.env.DET !== '0') for (let i = 0; i < Math.min(2, done.length); i++) { cur = done[i]; let r; try { r = await oneGame(cur, false); } catch (e) { viol('B-DETERM', `crash en repetición: ${e.message.slice(0, 100)}`); continue; }
    bump('determ'); if (r && r.sig !== sigs[i]) viol('B-DETERM', `la semilla ${cur} da resultados distintos en dos ejecuciones:\n   1) ${sigs[i].slice(0, 160)}\n   2) ${r.sig.slice(0, 160)}`); }
  console.log('\nContadores:', JSON.stringify(CNT));
  if (!VIOL.size) { console.log('ORÁCULO B: sin violaciones'); return; }
  console.log('VIOLACIONES:'); for (const [k, v] of [...VIOL].sort()) { console.log(`  ${k}: ${v.n}`); v.ex.forEach(x => console.log('     ' + x)); }
  process.exitCode = 1;
})();
