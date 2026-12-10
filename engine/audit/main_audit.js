// Oráculo de reglas WH40K 11e — auditoría frase a frase, independiente del motor.
// Uso: node audit/main_audit.js <partidas> <semilla> [facciónA facciónB]   (ONLY=n reproduce solo la partida n; ROUNDS=n limita rondas)
// Fuente de reglas: Reglas base 11e (40k-rules.warhammer-community.com/en/core-rules, v1.7). El oráculo NO usa funciones de reglas del motor
// (solo lee posiciones, perfiles y eventos); las geometrías y tablas están reescritas aquí desde el texto.
const fs = require('fs'), path = require('path');
const W = require('../index'), R = require('../roster'), N = require('../net'), { AI } = require('../ai');
const D = require('../../app/www/data/board_layouts.json'), db = R.loadDB();
const GAMES = +process.argv[2] || 4, SEED0 = +process.argv[3] || 1, ONLY = process.env.ONLY ? +process.env.ONLY : null, ROUNDS = +process.env.ROUNDS || 3, LIMIT = +process.env.PTS || 600;
const FA = process.argv[4], FB = process.argv[5];
const VIOL = new Map(); let curGame = 0; const CNT = {};
const bump = k => { CNT[k] = (CNT[k] || 0) + 1; };
const viol = (id, msg) => { const k = id; const e = VIOL.get(k) || { n: 0, ex: [] }; e.n++; if (e.ex.length < 4) e.ex.push(`g${curGame}: ${msg}`); VIOL.set(k, e); };

// ---------- bloque DICE: tablas de las reglas 05.01 / 05.02 contra las funciones del motor ----------
const A = require('../attack');
(function dice() {
  const need = (S, T) => (S >= 2 * T ? 2 : S > T ? 3 : S === T ? 4 : 2 * S <= T ? 6 : 5);       // 05.02: tabla del texto
  for (let S = 1; S <= 20; S++) for (let T = 1; T <= 20; T++) for (let r = 1; r <= 6; r++) for (const mod of [-3, -1, 0, 1, 3]) {
    const m = Math.max(-1, Math.min(1, mod));                                                     // 02.02.01: tirada de herir/impactar no se modifica más de ±1
    const exp = r === 1 ? 'fail' : r === 6 ? 'crit' : (r + m >= need(S, T) ? 'wound' : 'fail');
    const got = A.woundRoll(r, S, T, mod).result; if (got !== exp) viol('DICE-W', `S${S} T${T} tirada ${r} mod ${mod}: esperado ${exp}, motor ${got}`);
  }
  for (let sk = 2; sk <= 6; sk++) for (let r = 1; r <= 6; r++) for (const mod of [-3, -1, 0, 1, 3]) {
    const m = Math.max(-1, Math.min(1, mod)), exp = r === 1 ? 'fail' : r === 6 ? 'crit' : (r + m >= sk ? 'hit' : 'fail');
    const got = A.hitRoll(r, sk, mod).result; if (got !== exp) viol('DICE-H', `skill ${sk} tirada ${r} mod ${mod}: esperado ${exp}, motor ${got}`);
  }
})();

// ---------- geometría propia (03.03, 03.04, 14.01) ----------
const hd = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) - (a.r || 0) - (b.r || 0);               // distancia horizontal entre bordes de peana circular
const circ = m => !m.len && !m.hull;                                                               // solo peanas circulares (las ovaladas se omiten)
const live = u => u.models.filter(m => !m.destroyed && m.onBattlefield);
function coherent(u) {
  const a = live(u); if (a.length < 2 || !a.every(circ)) return true;
  if (!a.every(m => a.some(o => o !== m && hd(m, o) <= 2 + 1e-6) && a.every(o => o === m || hd(m, o) <= 9 + 1e-6))) return false;
  const seen = new Set([a[0]]), q = [a[0]]; while (q.length) { const c = q.pop(); for (const o of a) if (!seen.has(o) && hd(c, o) <= 2 + 1e-6) { seen.add(o); q.push(o); } } return seen.size === a.length;
}
const engagedWith = (u, g) => g.units.some(e => e.owner !== u.owner && e.location === 'battlefield' && live(e).some(o => live(u).some(m => circ(m) && circ(o) && hd(m, o) <= 2 + 1e-6 && Math.abs((m.z || 0) - (o.z || 0)) <= 5)));

// ---------- construcción de ejércitos reales ----------
const rng0 = s => () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
const FACS = ['space-marines', 'adeptus-custodes', 'chaos-space-marines', 'death-guard', 'thousand-sons', 'world-eaters', 'chaos-daemons', 'necrons', 'orks', 'tyranids', 'aeldari', 'astra-militarum', 'tau-empire', 'adepta-sororitas', 'grey-knights', 'drukhari', 'adeptus-mechanicus', 'imperial-knights', 'leagues-of-votann', 'genestealer-cults', 'emperor-s-children'];
const FNAME = { 'tau-empire': 'T’au Empire', 'emperor-s-children': 'Emperor’s Children' };
const title = s => FNAME[s] || s.split('-').map(w => w[0].toUpperCase() + w.slice(1)).join(' ');
function army(slug, rng) {
  const pool = db.filter(u => u.slug === slug && !u.legends && u.points && !/^(Aircraft)/i.test(u.name) && !(u.keywords || []).some(k => /^(aircraft|fortification)$/i.test(k)));
  const out = []; let pts = 0, tries = 0; const seenN = {};
  while (pts < LIMIT * 0.85 && tries++ < 400) {
    const u = pool[Math.floor(rng() * pool.length)]; if (!u || u.role === 'LEADER') continue; if ((seenN[u.name] || 0) >= 2) continue;
    let sz; try { sz = R.sizeRange(u); } catch (e) { continue; } const cnt = sz.min; let c; try { c = R.unitCost(u, cnt, (seenN[u.name] || 0) + 1); } catch (e) { continue; }
    if (!c || pts + c > LIMIT) continue; seenN[u.name] = (seenN[u.name] || 0) + 1; pts += c; out.push({ name: u.name, count: cnt });
  }
  return { list: out, pts };
}
const dets11 = N.detachmentList('11e');

async function oneGame(seed) {
  const rng = rng0(seed * 7919 + 13), slugs = [FA || FACS[Math.floor(rng() * FACS.length)], FB || FACS[Math.floor(rng() * FACS.length)]];
  const arm = slugs.map(s => army(s, rng)); if (arm.some(a => a.list.length < 2)) return null;
  const dsel = slugs.map(s => { const c = dets11.filter(d => d.faction === title(s)); return c.length ? [c[Math.floor(rng() * c.length)]] : []; });
  const lay = Object.keys(D)[seed % Object.keys(D).length];
  const init = N.makeInit({ lists: arm.map(a => a.list), layout: lay, seed, first: seed % 2, maxRounds: ROUNDS, dets: dsel, edition: '11e' }); if (process.env.PRIMARY) init.primary = process.env.PRIMARY;
  let g;
  const ais = [new AI(0, {}, { rng }), new AI(1, {}, { rng })]; let hs;
  g = N.createGame(init, { W, db, D, ask: null, notify: null }); hs = ais.map(a => a.handler(g)); g.askFn = async (k, p, pl, d) => { if (process.env.FIXED) { const F = process.env.FIXED.split('|'); if (k === 'secondaryMode') return 'fixed'; if (k === 'selectFixedMissions') return F; } return hs[p](k, p, pl, d); }; g.notifyFn = process.env.DBGN ? async (m) => { if (/battle-shock/i.test(m)) console.log('N:', m.slice(0, 200)); } : async () => {};
  if (process.env.DECK && g.secondaries) g.secondaries.deckNames = process.env.DECK.split('|');
  if (process.env.KWTRAP) { g.units.forEach(u => u.models.forEach(m => { let arr = m.keywords || []; Object.defineProperty(m, 'keywords', { configurable: true, enumerable: true, get() { const st = new Error().stack.split('\n').slice(2).map(l => /engine\/([\w]+\.js):(\d+)/.exec(l)).filter(Boolean); const f = st[0]; if (f && f[1] === 'unit.js') return arr; const key = f ? f[1] + ':' + f[2] : 'unknown'; (global.__kwtrap ||= {})[key] = (global.__kwtrap[key] || 0) + ((u.keywords || []).length ? 1 : 0); return arr; }, set(v) { arr = v; } }); })); }
  if (process.env.FFTEST) g.units.forEach((u, i) => { if (i % 2 === 0) u.models.forEach(m => { if (!(m.keywords || (m.keywords = [])).includes('FIGHTS FIRST')) m.keywords.push('FIGHTS FIRST'); }); });
  g.showTables = false; g.pointsLimit = [LIMIT, LIMIT];
  const ctx = { seed, slugs, dsel: dsel.map(d => d.map(x => x.detachment)), lay };
  instrument(g, ctx);
  ais.forEach(a => a.startBattle && a.startBattle(g));
  await g.setupBattle(0); await g.playBattle();
  ctx.round = g.round; ctx.alive = [0, 1].map(p => g.units.filter(u => u.owner === p).reduce((t, u) => t + live(u).length, 0)); ctx.vp = g.mission ? g.mission.vp.join('-') : '-';
  return ctx;
}

// ---------- hooks del oráculo ----------
function instrument(g, ctx) {
  g.on('startOfTurn', async gg => { gg.__ctl0 = new Map((gg.scenario.objectives || []).map(o => [o.id, o.controller])); });
  { const o0 = g.startAction.bind(g), UU = require('../unit');   // 16.01: elegibilidad para iniciar una acción, recalculada desde el texto de la regla
    g.startAction = async function (u, act, p) { const tf = g.tf(u), kw = k => UU.unitHas(u, k), oc = u.models.filter(m => !m.destroyed).map(m => m.prof.OC), fl = u.flags || {};
      const exc = fl.actionWhileShocked || fl.actionWhileEngaged || fl.actionAfterAdvance || fl.actionAfterMove || fl.actionAfterShoot;
      const bad = []; if (u.location !== 'battlefield') bad.push('no está en el campo'); if (kw('AIRCRAFT') || kw('FORTIFICATION')) bad.push('AIRCRAFT/FORTIFICATION'); if (u.battleShocked && !fl.actionWhileShocked) bad.push('battle-shocked');
      if (oc.every(x => x == null || x === 0)) bad.push('OC 0'); if (g.engagedWith(u).length && !kw('TITANIC') && !fl.actionWhileEngaged) bad.push('enzarzada'); if ((tf.advanced && !fl.actionAfterAdvance) || (tf.fellBack && !fl.actionAfterMove)) bad.push('avance/retirada'); if (tf.actionStarted) bad.push('ya inició otra acción');
      const su0 = g.stratUse.length, r = await o0(u, act, p); if (r) { bump('action:' + act.name); if (bad.length && !exc) viol('ACT-ELIG', `${u.name} inició ${act.name} siendo no elegible: ${bad.join(', ')}`); if (!kw('TITANIC') && !(fl.shootAfterAction) && g.shootingTypes(u).length) { if (g.stratUse.length > su0) bump('action:shootExemptStrat'); else viol('ACT-NOSHOOT', `${u.name} puede disparar tras iniciar ${act.name}`); } if (!tf.noCharge) viol('ACT-NOCHARGE', `${u.name} puede cargar tras iniciar ${act.name}`); } return r; }; }
  const unitsAll = () => g.units, seq = [], snap = new Map();
  const PH = ['command', 'movement', 'shooting', 'charge', 'fight'];
  let lastTurn = 0, phIdx = -1, startRound = {}, reservesStart = null;
  // ---- bloque ATK: recalcula desde el texto (05.01 impactar, 05.02 herir, 06 salvaciones) cada tirada que el motor registra ----
  g.atkTrace = { push(e) { atkCheck(e, g); } };
  g.on('stratagemUsed', async (gg, def, player, target) => {   // 10.xx: el mismo estratagema una sola vez por fase y jugador; una unidad no es objetivo de más de un estratagema por fase (salvo que la regla lo diga)
    bump('strat'); const SU = (g.__su ||= new Map()), key = `${gg.round}:${gg.turn}:${gg.phase}`, k1 = `${key}:${player}:${def.name}`;
    if (SU.has(k1)) viol('STRAT-ONCE', `${def.name} usado dos veces por J${player + 1} en ${key}`); SU.set(k1, 1);
    if (target && target.id != null) { const k2 = `${key}:${player}:T${target.id}`, prev = SU.get(k2); if (prev && prev !== def.name) viol('STRAT-TGT', `${target.name} objetivo de ${prev} y ${def.name} en ${key}`); SU.set(k2, def.name); }
  });
  g.on('unitDestroyed', async (gg, u) => { (g.__kills ||= []).push({ turn: gg.turn, owner: u.owner, id: u.id }); });
  g.on('startOfBattle', async () => {   // bloque MISS: cada entrada de PV de misión se recalcula desde el texto de la carta y el estado de los objetivos
    if (!g.mission || !g.mission.log) return; const L = g.mission.log, Cd = require('../missions').CARDS;
    const vps = new Map(); for (const c of Object.values(Cd)) for (const sec of (c.scoring || [])) for (const it of sec.items) { const t = it.text.replace(/\s+/g, ' ').trim(); (vps.get(t) || vps.set(t, new Set()).get(t)).add(it.vp); }
    L.push = function (e) { missCheck(e, g, vps); return Array.prototype.push.call(this, e); };
  });
  g.on('missionEndOfTurn', async (gg, pl) => { if (!g.secondaries || !g.secondaries.setup) return; const st = g.secondaries.st[pl]; if (st.active.includes('BEHIND ENEMY LINES')) secZoneCheck({ card: 'BEHIND ENEMY LINES', raw: 0, round: gg.round, missed: true }, g, pl); const o2 = g.secondaries.st[1 - pl]; if (o2.active.includes('BEACON')) secZoneCheck({ card: 'BEACON', raw: 0, round: gg.round }, g, 1 - pl); });
  g.on('startOfBattle', async () => { if (!g.secondaries) return; g.secondaries.st.forEach((st, who) => { const L = st.log; L.push = function (e) { secZoneCheck(e, g, who); return Array.prototype.push.call(this, e); }; }); });
  let enhDone = false;
  g.on('startOfRound', async () => { if (enhDone) return; enhDone = true;   // bloque ENH (tras assignEnhancements, que corre en startOfBattle): mejoras solo en CHARACTER (salvo «unit only»), nunca en EPIC HERO, y la restricción de palabras clave se cumple
    const raw = require('../detachments_raw.json'), up = a => [...a].map(x => String(x).toUpperCase());
    for (const u of g.units) if (u.enhancement) { bump('enh:checked'); const kws = new Set([...(u.keywords || []), ...(u.models || []).flatMap(m => m.keywords || []), ...(u.sheet && u.sheet.keywords || []), ...(u.components || []).flatMap(c => (c.unit && c.unit.models || []).flatMap(m => m.keywords || []))].map(x => String(x).toUpperCase()));
      const en = (raw.filter(d => String(d.detachment || d.name || '').toLowerCase() === String(u.enhancement.detachment || '').toLowerCase()).flatMap(d => d.enhancements || []).find(e => String(e.name).toLowerCase() === String(u.enhancement.name).toLowerCase())) || raw.flatMap(d => d.enhancements || []).find(e => String(e.name).toLowerCase() === String(u.enhancement.name).toLowerCase()), r = (en && en.restriction) || '';
      if (kws.has('EPIC HERO')) viol('ENH', `${u.name} lleva la mejora ${u.enhancement.name} siendo EPIC HERO`);
      if (!/unit only/i.test(r) && !(g.units.some(x => x === u) && (kws.has('CHARACTER') || (u.components || []).some(c => c.unit && (c.unit.models || []).some(m => (m.keywords || []).map(k => String(k).toUpperCase()).includes('CHARACTER')))))) viol('ENH', `${u.name} lleva la mejora ${u.enhancement.name} sin ser CHARACTER`);
      { const lm = /^(?:LEADER|SUPPORT): ([^\n]+)\n([A-Z0-9’' \-\/,]+?)( \(excluding ([A-Z0-9’' \-\/,]+?) models?\))? (model|models|unit) only\.?$/.exec(r.trim());   // «LEADER: A, B⏎KW or KW model only»: el portador lidera alguna de A/B y tiene las palabras clave
        if (lm) { const lead = lm[1].split(/, | or /).map(x => x.trim().toUpperCase()), names = (u.components || []).map(c => String(c.name || (c.unit && c.unit.name) || '').toUpperCase()); bump('enh:leader');
          const att = names.some(n => lead.includes(n)) || (u.components || []).some(c => (c.unit && lead.includes(String(c.unit.name).toUpperCase())));
          if (!att && (u.components || []).length > 1) viol('ENH-LEADER', `${u.name}: ${u.enhancement.name} exige liderar ${lm[1]}; componentes: ${names.join(',')}`);
          if (lm[4] && lm[4].split(/, | or /).some(k => kws.has(k.trim()))) viol('ENH-EXCL', `${u.name}: ${u.enhancement.name} excluye ${lm[4]}`); } }
      { const exm = /^(.+?) \(excluding ([A-Z0-9’' \-\/,]+?) models?\) (model|models|unit) only\.?$/.exec(r.trim()); if (exm && exm[2].split(/, | or /).some(k => kws.has(k.trim()))) viol('ENH-EXCL', `${u.name}: ${u.enhancement.name} excluye ${exm[2]}`); const sm = /^\[?([A-Z0-9’' \-\/,\[\]]+?)\]? (model|models|unit) only\.?$/.exec(exm ? (exm[1] + ' model only.') : r.trim());   // restricción simple «KW[/KW] model|unit only»: el portador debe tener todas las palabras clave de alguna alternativa
        if (sm) { const ks = () => [...kws].sort((x, y) => y.length - x.length), okAlt = alt => { let rest = alt.trim(); while (rest) { const k = ks().find(k => rest === k || rest.startsWith(k + ' ')); if (!k) return null; rest = rest.slice(k.length).trim(); } return true; };
          for (const nm of [u.name, ...(u.components || []).map(c => c.name || (c.unit && c.unit.name))]) if (nm) kws.add(String(nm).toUpperCase());
          const alts = sm[1].replace(/[\[\]]/g, '').split(/\/|, | or /).map(x => x.trim()).filter(Boolean); const res = alts.map(okAlt); bump('enh:kwRestr'); if (!res.some(x => x)) {
            viol('ENH-KW', `${u.name}: ${u.enhancement.name} exige «${sm[1]} ${sm[2]}»; palabras clave: ${[...kws].join(',').slice(0, 160)}`); } } }
      const mm = /^([A-Z0-9’' \-]+?) model only\.?$/.exec(r.trim()); if (mm && /^(INFANTRY WARBOSS|WARBOSS)$/.test(mm[1]) && !kws.has('WARBOSS')) viol('ENH', `${u.name}: ${u.enhancement.name} exige ${mm[1]}`); }
  });
  g.on('startOfBattle', async () => {
    // 20.01: antes de la batalla, puntos en reservas estratégicas <= 50 % del límite
    const lim = LIMIT * 0.5; for (const p of [0, 1]) { const s = g.units.filter(u => u.owner === p && u.location === 'reserves' && !u.flags.reserveExempt).reduce((t, u) => t + (u.points || 0), 0); if (s > lim) viol('RES-50', `J${p + 1}: ${s} pts en reservas > ${lim}`); }
    for (const u of g.units) if (u.location === 'reserves') startRound[u.id] = true;
  });
  g.on('startOfTurn', async (gg, p) => { phIdx = -1; if (gg.turn !== lastTurn + 1) viol('TURN', `turno ${gg.turn} tras ${lastTurn}`); lastTurn = gg.turn; if (gg.active !== p) viol('TURN', 'jugador activo distinto'); });
  g.on('startOfPhase', async (gg, ph) => { const i = PH.indexOf(ph); if (i !== phIdx + 1) viol('PHASE', `fase ${ph} fuera de orden (esperada ${PH[phIdx + 1]})`); phIdx = i;
    for (const pl of [0, 1]) if (gg.players[pl].cp < 0) viol('CP', `CP negativos J${pl + 1}: ${gg.players[pl].cp}`);
    for (const u of gg.units) for (const m of u.models) if (!m.destroyed) { snap.set(m, { x: m.x, y: m.y }); } });
  // FF (12.04 / 24.13): una unidad no Fights First no se elige a luchar si una unidad Fights First propia sigue elegible (paso «Resolve Fights First Combats»)
  g.on('startOfFight', async () => { g.__fought = new Set(); for (const x of g.units) x.__engStart = x.location === 'battlefield' && !!(g.engaged && g.engaged(x)); });
  g.on('unitSelectedToFight', async (gg, u, pl) => { const done = g.__fought || (g.__fought = new Set()); bump('ff:selected');
    const kwFF = x => { const al = x.models.filter(m => !m.destroyed); return al.length > 0 && al.every(m => { const k = [...(m.keywords || []), ...((x.components || []).find(c => c.models && c.models.includes(m)) || x).keywords || []].map(z => String(z).toUpperCase()); return k.includes('FIGHTS FIRST'); }); };
    const eligible = x => x.owner === u.owner && x !== u && !done.has(x) && x.location === 'battlefield' && x.models.some(m => !m.destroyed) && (x.__engStart || (x.flags && x.flags.chargedThisTurn));
    const isFF = kwFF(u) || (g.fightFirst && g.fightFirst(u)); if (kwFF(u)) bump('ff:staticFF'); if (g.units.some(x => x.owner === u.owner && x !== u && kwFF(x))) bump('ff:conFFpropia');
    if (!isFF) { const bad = g.units.find(x => kwFF(x) && eligible(x) && x.__engStart); if (bad) viol('FF-ORD', `J${u.owner + 1} eligió ${u.name} (no Fights First) con ${bad.name} (Fights First) aún elegible`); }
    done.add(u); });
  g.on('unitSelectedToMove', async (gg, u) => { g.__sel = { u, shocked: !!u.battleShocked, n: u.models.filter(m => !m.destroyed).length, hz: [] }; });
  g.on('unitSelectedToMove', async (gg, u) => { for (const m of u.models) if (!m.destroyed) snap.set(m, { x: m.x, y: m.y }); u.__preLoc = u.location; });
  g.on('unitSetUp', async (gg, u) => { for (const m of u.models) if (!m.destroyed) snap.set(m, { x: m.x, y: m.y }); });
  g.on('unitMoved', async (gg, u, type) => {
    bump('unitMoved:' + type);
    if (u.location !== 'battlefield') return; if (['pilein', 'consolidate', 'fight', 'charge', 'setup'].includes(type)) { for (const m of u.models) if (!m.destroyed) snap.set(m, { x: m.x, y: m.y }); return; }
    if (!['normal', 'advance', 'fallback', 'remain'].includes(type)) return;
    if (type === 'fallback' && g.__sel && g.__sel.u === u) { const S = g.__sel; bump('fb:checked'); const fl = u.flags || {};
      if (S.shocked && !fl.desperateAuto && !fl.mtm && !S.hz.length && !(g.fortEngaged && g.fortEngaged(u))) viol('FB-DESP', `${u.name} en battle-shock se retiró sin tiradas de peligro (09.07)`);
      if (S.hz.length && S.hz[0] !== S.n && !(fl.extraHazard)) viol('FB-DESP-N', `${u.name}: ${S.hz[0]} tiradas de peligro en escape desesperado, debían ser ${S.n} (una por modelo)`); }
    // 03.01: el desplazamiento de cada modelo no supera la distancia máxima del movimiento (M, +D6 en Advance)
    for (const m of live(u)) { const s = snap.get(m); if (!s) continue; const d = Math.hypot(m.x - s.x, m.y - s.y); const base = (m.prof && +m.prof.M) || 0; const cap = base + (type === 'advance' ? 6 : 0) + mvBonus(u, g, base) + (u.flags && +u.flags.moveSet > base ? +u.flags.moveSet - base : 0) + (type === 'advance' ? ((u.flags && +u.flags.advRollBonus) || 0) : 0);
      if (d > cap + 1e-6 && !(type === 'advance' && u.flags && u.flags.advNoMax && (bump('move:advSinMax') || true)) && (g.phase === 'movement' || bump('move:fueraDeMovimiento') === 0)) viol('MOVE-DIST', `ph=${g.phase}/t${g.turn}/a${g.active} own=${u.owner} ${u.name} (${type}) movió ${d.toFixed(1)}" con M ${base}" ef:${(g.activeEffects||[]).filter(x=>x.target===u).map(x=>x.stratagem+jj(x.ops)).join('|')} fl:${Object.keys(u.flags).filter(k=>u.flags[k]).join(',').slice(0,150)}`);
      if (m.x < -1e-6 || m.y < -1e-6 || m.x > 60 + 1e-6 || m.y > 44 + 1e-6) viol('MOVE-EDGE', `${u.name} fuera del tablero (${m.x.toFixed(1)},${m.y.toFixed(1)})`); }
    for (const m of live(u)) snap.set(m, { x: m.x, y: m.y });   // movimientos adicionales (estratagemas «Normal move de hasta D6») se miden desde la posición tras el movimiento anterior
    if (!coherent(u)) viol('COH-MOVE', `${u.name} acabó el movimiento (${type}) fuera de coherencia`);
    if (['normal', 'advance'].includes(type) && engagedWith(u, g) && !(u.flags && (u.flags.canEndEngaged))) viol('MOVE-ENGAGE', `${u.name} acabó un movimiento ${type} en alcance de enfrentamiento`);
  });
  g.on('chargeMoveEnded', async (gg, u) => {
    const ovalNear = gg.units.some(e => e.owner !== u.owner && e.location === 'battlefield' && live(e).some(o => !circ(o) && live(u).some(m => Math.hypot(((snap.get(m) || m).x) - o.x, ((snap.get(m) || m).y) - o.y) <= 20)));   // enemigo de peana ovalada cerca: no se mide
    if (ovalNear) { bump('charge:oval'); return; }
    if (u.location === 'battlefield') { bump('charge');   // 11.04/11.05: cada modelo se mueve ≤ 12" (tirada máx. 2D6 = 12) y la unidad acaba enzarzada con un objetivo que estaba a ≤ 12" al declarar
      for (const m of live(u)) { const s0 = snap.get(m); if (!s0) continue; const d = Math.hypot(m.x - s0.x, m.y - s0.y); if (d > 12 + 1e-6 && !(u.flags && (u.flags.chargeMod || u.flags.chargeDyn))) viol('CHARGE-DIST', `${u.name} cargó ${d.toFixed(1)}" (máximo 12")`); }
      const before = g.units.filter(e => e.owner !== u.owner && e.location === 'battlefield' && live(e).length && engagedWith(u, g)); void before;
      if (live(u).every(circ) && !engagedWith(u, g) && !(u.flags && (u.flags.canEndEngaged))) viol('CHARGE-END', `${u.name} terminó una carga sin quedar enzarzada [eng=${gg.engagedWith(u).map(x => x.name)}; ${live(u).slice(0,2).map(m => m.x.toFixed(1) + ',' + m.y.toFixed(1) + ',z' + (m.z || 0) + ',r' + m.r).join(' ')}; tg ${gg.units.filter(e => e.owner !== u.owner && e.location === 'battlefield').map(e => e.name + ':' + Math.min(...live(e).map(o => Math.hypot(o.x - live(u)[0].x, o.y - live(u)[0].y) - (o.r || 0) - (live(u)[0].r || 0)).concat([99])).toFixed(1)).slice(0,3)}]`);
      const ok = g.units.some(e => e.owner !== u.owner && e.location === 'battlefield' && live(e).length && live(e).every(circ) && live(u).some(m => { const s0 = snap.get(m); return s0 && live(e).some(o => Math.hypot(s0.x - (snap.get(o) || o).x, s0.y - (snap.get(o) || o).y) - (m.r || 0) - (o.r || 0) <= 12 + 1e-6); }));
      if (live(u).every(circ) && !ok && u.owner === gg.active) viol('CHARGE-RANGE', `${u.name} cargó sin ningún enemigo a ≤12" al inicio de la fase (fase ${gg.phase}, turno ${gg.turn}, activo ${gg.active}, dueño ${u.owner}; enemigos: ${gg.units.filter(e => e.owner !== u.owner && e.location === 'battlefield').map(e => e.name + ':' + Math.min(...live(e).map(o => { const s0 = snap.get(o) || o; return live(u).reduce((t, m) => Math.min(t, Math.hypot((snap.get(m) || m).x - s0.x, (snap.get(m) || m).y - s0.y) - (m.r || 0) - (o.r || 0)), 99); })).toFixed(1)).join(', ')})`); }
  });
  g.on('beforeIngress', async (gg, u) => { u.__ing = true; });
  g.on('unitSetUp', async (gg, u) => {
    bump('unitSetUp');   // llegada desde reservas: no antes de la ronda 2 salvo efecto "ronda + 1" (20.03 y su FAQ)
    if (u.__preLoc === 'reserves' && gg.round + (u.flags && u.flags.roundPlus1 ? 1 : 0) < 2 && !(u.flags && u.flags.ingressRound1)) viol('RES-ROUND', `${u.name} llegó de reservas en la ronda ${gg.round}`);
    if (u.__ing) {   // 20.04 / 24.09: ingress a >8" horizontales de todo enemigo; sin Deep Strike, íntegra a ≤6" de un borde
      const B = (gg.scenario && gg.scenario.board) || { w: 60, h: 44 }, ms = live(u).filter(circ), foes = gg.units.filter(e => e.owner !== u.owner && e.location === 'battlefield').flatMap(live).filter(circ);
      const deepO = u.models.filter(m => !m.destroyed).every(m => require('../unit').modelKw(m).includes('DEEP STRIKE') || (m.mods && m.mods.deepStrike)) || !!(u.sheet && ((u.sheet.rules || {}).core || []).some(c => /^deep strike/i.test(c)));
      bump(deepO ? 'ds:deep' : 'ds:edge');
      for (const m of ms) { const dmin = Math.min(...foes.map(o => hd(m, o)), 1e9); if (dmin <= 6 + 1e-6) viol('INGRESS-8', `${u.name} (${deepO ? 'Deep Strike' : 'borde'}) puesta a ${dmin.toFixed(2)}" de un enemigo`); else if (dmin <= 8 + 1e-6) bump('ds:6a8');
        if (!deepO) { const d = Math.min(m.x, m.y, B.w - m.x, B.h - m.y) + m.r; if (d > 6 + 1e-6) bump('ds:bordeFuera'); } }
    }
    u.__ing = false;
    if (!coherent(u)) viol('COH-SETUP', `${u.name} colocada fuera de coherencia`);
  });
  const checkState = (where) => {
    for (const u of g.units) { for (const m of u.models) { const W0 = m.prof && +m.prof.W; if (m.destroyed) continue; if (typeof m.wounds === 'number') { if (m.wounds <= 0) viol('HP', `${u.name}: modelo vivo con ${m.wounds} heridas (${where})`); if (W0 && m.wounds > W0 + 1e-6 && !(m.mods && m.mods.extraW)) viol('HP', `${u.name}: ${m.wounds} heridas > W ${W0} (${where}) enh=${u.enhancement && u.enhancement.name} kw=${(m.keywords||[]).slice(0,5)} comp=${(u.components||[]).map(c=>c.unit&&c.unit.name).join('+')}`); } if (!Number.isFinite(m.x) || !Number.isFinite(m.y)) viol('POS', `${u.name}: posición no finita (${where})`); } }
    for (const pl of [0, 1]) if (g.players[pl].cp < 0) viol('CP', `CP negativos J${pl + 1} (${where})`);
  };
  // BS (08.03 / 01.07): quién debe tirar battle-shock, una sola tirada por unidad, y consecuencias del resultado
  { const half = u => { const al = u.models.filter(m => !m.destroyed && m.wounds > 0), S = u.startingStrength || u.models.length;
      if (S === 1) { const m = u.models[0]; return !!m && !m.destroyed && m.wounds * 2 <= (m.prof ? m.prof.W : 1) ; } return al.length * 2 <= S; };
    g.on('startOfCommand', async () => { if (g.__bs) g.__bs.step = false; });
    g.on('stratagemUsed', async () => { if (g.__bs && g.phase === 'command') g.__bs.strat = true; });
    g.on('gainCoreCP', async (gg, p) => { const req = new Map(); for (const u of g.units) if (u.owner === p && (u.location === 'battlefield' || u.location === 'embarked' || u.location === 'reserves') && u.models.some(m => !m.destroyed)) { const sh = !!u.battleShocked, hf = half(u); if (sh || hf) req.set(u, { sh, hf }); } g.__bsDbg = new Map(g.units.filter(u => u.owner === p).map(u => [u, u.location + '/' + u.models.map(m => m.wounds + (m.destroyed ? 'd' : '')).join(',')])); g.__bs = { p, req, rolled: new Map(), round: gg.round, turn: gg.turn, step: true }; });
    const note = (kind) => async (gg, u) => { const B = g.__bs; if (!B || g.phase !== 'command' || !B.step) return; bump('bs:' + kind); const n = (B.rolled.get(u) || 0) + 1; B.rolled.set(u, n);
      if (n > 1 && !B.strat) viol('BS-UNA', `${u.name} hizo ${n} tiradas de battle-shock en la misma fase de Mando`);
      if (u.owner === B.p && !B.req.has(u) && !half(u) && !u.battleShocked && !(g.bsExtraFns || []).length) viol('BS-REQ', `${u.name} [ss=${u.startingStrength} n=${u.models.length} viv=${u.models.filter(m=>!m.destroyed).length} W=${u.models[0]&&u.models[0].prof.W} w=${u.models.map(m=>m.wounds+(m.destroyed?'d':'')).join(',')} atOrBelowHalf snap=${(g.__bsDbg||new Map()).get(u)} act=${B.p}/${u.owner}] tira battle-shock sin estar en battle-shock ni a/bajo media fuerza (R${B.round})`); };
    g.on('battleShockFailed', note('failed')); g.on('battleShockPassed', note('passed'));
    g.on('endOfPhase', async (gg) => { const B = g.__bs; if (!B || gg.phase !== 'command' || B.done === gg.turn + ':' + gg.round) return; B.done = gg.turn + ':' + gg.round;
      for (const [u, r] of B.req) { if (!u.models.some(m => !m.destroyed)) continue; if (!B.rolled.get(u) && !(u.flags && (u.flags.autoBS || u.flags.bsAuto)) && ['battlefield', 'embarked', 'reserves'].includes(u.location)) viol('BS-REQ', `${u.name} (${r.sh ? 'en battle-shock' : 'media fuerza'}) no hizo tirada de battle-shock`);
        if (!B.rolled.get(u) && r.sh && u.location === 'battlefield' && !u.battleShocked) bump('bs:unshockSinTirada'); } }); }
  g.on('endOfPhase', async () => { bump('endOfPhase'); checkState('fin de fase'); });
  const srng = rng0(ctx.seed || 1);
  g.on('endOfTurn', async () => {   // estímulo: separa un modelo (03.03 «Regaining coherency»); el motor debe retirarlo y el oráculo lo exige en missionEndOfTurn
    if (srng() > 0.3) return; const c = g.units.filter(u => u.location === 'battlefield' && live(u).length >= 3 && live(u).every(circ)); if (!c.length) return;
    const u = c[Math.floor(srng() * c.length)], ms = live(u), m = ms[ms.length - 1]; m.x = Math.min(58, m.x + 14); m.y = Math.min(42, m.y + 9); bump('cohStimulus');
  });
  // 14.02: control de objetivos recalculado tras cada actualización del motor (fin de fase/turno/ronda)
  g.__objCheck = () => {
    for (const o of (g.scenario.objectives || [])) { if (o.secured != null || o.corrupted != null || o.terrain || o.area) continue;
      const lv = [0, 0], edge = [9e9, 9e9]; let near = false; o.__dbg = [];
      for (const u of g.units) { if (u.location !== 'battlefield') continue; for (const m of live(u)) { const oc = m.prof && m.prof.OC; if (u.flags && (u.flags.ocFn || u.flags.bsOC != null || u.flags.bsOCHalf)) { near = true; continue; } if (typeof oc !== 'number' && !(oc >= 1)) continue; const d = Math.hypot(m.x - o.x, m.y - o.y) - (m.r || 0) - (o.r || 0.79); if ((!circ(m) || (m.z || 0) > 0.05) && Math.hypot(m.x - o.x, m.y - o.y) < 14) near = true; if (d <= 3 + 1e-6) { lv[u.owner] += +oc; (o.__dbg ||= []).push(u.owner + ':' + u.name + ':' + oc + ':' + Object.keys(u.flags || {}).filter(k => /oc|OC|bs|control|obj/i.test(k)).join('/')); } if (Math.abs(d - 3) < 0.2) near = true; } }
      if (near || u0(g, o)) continue;   // distancias en el límite o efectos de OC no modelados: se omite
      bump('objChecked'); const exp = lv[0] > lv[1] ? 0 : lv[1] > lv[0] ? 1 : null; const prev = o.controller;
      if (exp !== null && prev !== exp && !g.units.some(u => u.battleShocked)) viol('OBJ', `eng=${(() => { try { return JSON.stringify(require('../terrain').controlLevels(o, g.units, g.scenario).lv) + ' sec=' + o.secured + ' cor=' + o.corrupted + ' st=' + o.securedTurn + ' lb=' + JSON.stringify(o.locBoost) + ' ph=' + g.phase; } catch (e) { return String(e); } })()} [${(o.__dbg || []).join(' ; ')}] ${JSON.stringify(Object.keys(o))} objetivo ${o.id}: niveles ${lv.join('-')} → controla J${exp + 1}, motor ${prev == null ? 'nadie' : 'J' + (prev + 1)}`);
    }
  };
  { const ou = g.updateObjectives.bind(g); g.updateObjectives = function () { const r = ou(); try { g.__objCheck(); } catch (e) { viol('ORACLE-ERR', String(e)); } return r; }; }
  g.on('missionEndOfTurn', async () => {
    bump('endOfTurn');   // 03.03 tras "Fin de turno": todas las unidades en campo en coherencia; 14.02 control de objetivos
    for (const u of g.units) if (u.location === 'battlefield' && !coherent(u)) viol('COH-END', `${u.name} sigue fuera de coherencia al final del turno`);
    if (g.mission) { const v = g.mission.vp; g.__vp = g.__vp || [0, 0]; for (const p of [0, 1]) { if (!Number.isFinite(v[p]) || v[p] < g.__vp[p]) viol('VP', `PV de J${p + 1} bajan o no son finitos: ${g.__vp[p]} → ${v[p]}`); g.__vp[p] = v[p]; } bump('vpChecked');
      for (const e of (g.mission.log || [])) if (!(e.vp >= 0) || !Number.isInteger(e.vp)) viol('VP', `entrada de PV inválida ${JSON.stringify(e).slice(0, 120)}`); }
    checkState('fin de turno');
  });
}
const u0 = (g, o) => false;
const jj = o => { try { return JSON.stringify(o, (k, v) => (k === 'models' || k === 'unit' || k === 'target' ? undefined : v)).slice(0, 80); } catch (e) { return '?'; } };
// bonificaciones de Move activas sobre la unidad (efectos: +N" a M, M fijado, bono de Advance sin tirada); 03.01 + texto de cada efecto
function mvBonus(u, g, base) { let add = 0, set = 0; for (const x of (g.activeEffects || [])) if (x.target === u) for (const o of (x.ops || [])) { if (o.k === 'unit.moveBonus' && typeof o.n === 'number') add += o.n; else if (o.k === 'move' && (!isNaN(+o.dist) || /^D[36]$/i.test(String(o.dist)))) set = Math.max(set, (/^D([36])$/i.exec(String(o.dist)) ? +/^D([36])$/i.exec(String(o.dist))[1] : +o.dist) - base); else if (o.k === 'sa.run') set = Math.max(set, 6 - base); else if (o.k === 'unit.stat' && o.stat === 'M') { if (typeof o.n === 'number' && o.n > 0) add += o.n; if (typeof o.set === 'number') set = Math.max(set, o.set - base); } }
  return Math.max(add, set) + ((u.flags && +u.flags.advBonus) || 0) ; }
const U2kw = u => new Set((u.models || []).flatMap(m => m.keywords || []).map(k => String(k).toUpperCase()));
const killsNow = (g, owner) => (g.__kills || []).filter(k => k.turn === g.turn && k.owner === owner).length;

// Secundarias de zona: recalcula desde el texto de la carta (BEHIND ENEMY LINES, DEFEND STRONGHOLD) usando los polígonos de layouts.js
function secZoneCheck(e, g, p) {
  if (!['BEHIND ENEMY LINES', 'DEFEND STRONGHOLD', 'BEACON'].includes(e.card)) return;
  const opp = 1 - p, LY = require('../layouts').LAYOUTS[g.layout && g.layout.id], ap = g.layout ? g.layout.attackerPlayer : 0; if (!LY) return;
  const zp = who => LY[who === ap ? 'attacker' : 'defender'];
  const pts = m => { const a = [[m.y, m.x]]; for (let i = 0; i < 8; i++) a.push([m.y + m.r * Math.sin(i * Math.PI / 4), m.x + m.r * Math.cos(i * Math.PI / 4)]); return a; };
  const inZ = (who, x, y) => zp(who).some(pl => pipP([x, y], pl)) && !(LY.cut || []).some(d => Math.hypot(x - d.c[0], y - d.c[1]) < d.r);
  const liv = u => u.models.filter(m => !m.destroyed && m.onBattlefield);
  const U = g.units.filter(u => u.location === 'battlefield' && liv(u).length);
  if (e.card === 'BEACON') {
    const bu = g.secondaries.st[p].beacon, onB = !!bu && bu.location === 'battlefield' && liv(bu).length > 0;
    const inZone = onB && liv(bu).some(m => pts(m).some(([x, y]) => inZ(p, x, y)));
    bump('miss:zonaSec'); if (e.raw >= 3 && (!onB || inZone)) viol('MISS-ZONA', `BEACON J${p + 1}: ${e.raw} PV con baliza ${!onB ? 'fuera del campo' : 'dentro de su zona'}`);
    if (e.raw === 0 && onB && !inZone) viol('MISS-ZONA', `BEACON J${p + 1}: baliza en campo y fuera de su zona pero 0 PV`);
    return;
  }
  if (e.card === 'BEHIND ENEMY LINES') {
    const n = U.filter(u => u.owner === p && !U2kw(u).has('AIRCRAFT') && !u.battleShocked && liv(u).every(m => pts(m).every(([x, y]) => inZ(opp, x, y)))).length;
    bump('miss:zonaSec'); const exp = Math.min(5, 3 * n); if (e.raw !== exp) viol('MISS-ZONA', `BEHIND ENEMY LINES J${p + 1}: ${n} unidades dentro → ${exp} PV, motor ${e.raw} (ronda ${e.round})`);
  } else {
    const noEn = !U.some(u => u.owner === opp && liv(u).some(m => pts(m).some(([x, y]) => inZ(p, x, y))));
    bump('miss:zonaSec'); if (e.raw === 5 && !noEn) viol('MISS-ZONA', `DEFEND STRONGHOLD J${p + 1}: 5 PV con enemigos en su zona`);
    if (e.raw === 3 && noEn) viol('MISS-ZONA', `DEFEND STRONGHOLD J${p + 1}: 3 PV pero no hay enemigos en su zona (faltan +2)`);
  }
}
function missCheck(e, g, vps) {
  const t = String(e.text).replace(/\s+/g, ' ').trim(), p = e.p, opp = 1 - p, obs = g.scenario.objectives || [], mine = obs.filter(o => o.controller === p), th = obs.filter(o => o.controller === opp);
  const home = (o, q) => o.role === 'home' + q, anyH = o => o.role === 'home0' || o.role === 'home1', mineEx = mine.filter(o => !home(o, p));
  const T = {
    'You control one or more central objectives.': () => +mine.some(o => o.role === 'central'),
    'You control one or more objectives (excluding your home objective).': () => +(mineEx.length > 0),
    'You control one or more objectives (excluding home objectives).': () => +(mine.some(o => !anyH(o))),
    'For each objective you control (excluding your home objective).': () => mineEx.length,
    'For each objective you control.': () => mine.length,
    'You control one or more objectives you did not control at the start of the turn (excluding your home objective).': () => +mineEx.some(o => (g.__ctl0 || new Map()).get(o.id) !== p),
    'For each objective you control that you did not control at the start of the turn (excluding your home objective).': () => mineEx.filter(o => (g.__ctl0 || new Map()).get(o.id) !== p).length,
    'You control more objectives than your opponent.': () => +(mine.length > th.length),
    "You control your opponent's home objective.": () => +obs.some(o => home(o, opp) && o.controller === p),
    'You control two or more objectives.': () => +(mine.length >= 2), 'You control three or more objectives.': () => +(mine.length >= 3), 'You control four or more objectives.': () => +(mine.length >= 4),
    'You control one or more central objectives and one or more expansion objectives.': () => +(mine.some(o => o.role === 'central') && mine.some(o => o.role === 'expansion')),
    'One or more enemy units were destroyed this turn.': () => +(killsNow(g, opp) > 0), 'For each enemy unit destroyed this turn.': () => killsNow(g, opp) };
  // zonas de despliegue (Layouts Key del EC): polígonos en coordenadas de página 44x60; el motor usa x=y_página, y=x_página
  const LY = require('../layouts').LAYOUTS[g.layout && g.layout.id], ap = g.layout ? g.layout.attackerPlayer : 0;
  if (LY) { const zp = who => LY[who === ap ? 'attacker' : 'defender'], pipp = (x, y, poly) => pipP([x, y], poly);
    const pts = m => { const a = [[m.y, m.x]]; for (let i = 0; i < 8; i++) a.push([m.y + m.r * Math.sin(i * Math.PI / 4), m.x + m.r * Math.cos(i * Math.PI / 4)]); return a; };
    const inZ = (who, x, y) => zp(who).some(pl => pipp(x, y, pl)) && !(LY.cut || []).some(d => Math.hypot(x - d.c[0], y - d.c[1]) < d.r);
    const liv = u => u.models.filter(m => !m.destroyed && m.onBattlefield && circ(m));
    const unitWithin = (u, who) => liv(u).some(m => pts(m).some(([x, y]) => inZ(who, x, y))), wholly = (u, who) => liv(u).length && liv(u).every(m => pts(m).every(([x, y]) => inZ(who, x, y)));
    const mineU = g.units.filter(u => u.owner === p && u.location === 'battlefield' && liv(u).length && !U2kw(u).has('AIRCRAFT') && !u.battleShocked), theirU = g.units.filter(u => u.owner === opp && u.location === 'battlefield' && liv(u).length);
    const nOpp = mineU.filter(u => wholly(u, opp)).length;
    T['No enemy units are within your deployment zone.'] = () => +!theirU.some(u => unitWithin(u, p));
    T["One unit from your army (excluding AIRCRAFT and Battle-shocked units) is wholly within your opponent's deployment zone."] = () => +(nOpp >= 1);
    T["Two or more units from your army (excluding AIRCRAFT and Battle-shocked units) are wholly within your opponent's deployment zone."] = () => +(nOpp >= 2);
    T["For each friendly unit (excluding AIRCRAFT and battle-shocked units) wholly within your opponent's deployment zone."] = () => nOpp; }
  const f = T[t]; if (!f) { bump('miss:sinOraculo'); bump('sin:' + t.slice(0, 140)); return; } bump('miss:checked'); if (/deployment zone/.test(t)) bump('miss:zona');
  const n = f(), V = [...(vps.get(t) || [])];
  if (!V.some(v => v * n === e.vp)) viol('MISS-VP', `R${g.round} J${p + 1}: «${t.slice(0, 70)}» → motor +${e.vp} PV; oráculo n=${n} (valores de carta ${V.join('/')}) controlan J1/J2 ${obs.filter(o => o.controller === 0).length}/${obs.filter(o => o.controller === 1).length}`);
}
// ---- LOS (13.10 Obscuring): un impacto a distancia es ilegal si TODOS los rayos entre las peanas cruzan un área con terreno light/dense en la que no está ninguno de los dos ----
const pipP = (pt, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > pt[1]) !== (yj > pt[1]) && pt[0] < (xj - xi) * (pt[1] - yi) / (yj - yi) + xi) c = !c; } return c; };
const segX = (p, q, a, b) => { const d = (q[0] - p[0]) * (b[1] - a[1]) - (q[1] - p[1]) * (b[0] - a[0]); if (!d) return false; const t = ((a[0] - p[0]) * (b[1] - a[1]) - (a[1] - p[1]) * (b[0] - a[0])) / d, u = ((a[0] - p[0]) * (q[1] - p[1]) - (a[1] - p[1]) * (q[0] - p[0])) / d; return t >= 0 && t <= 1 && u >= 0 && u <= 1; };
const polyHit = (p, q, poly) => pipP(p, poly) || pipP(q, poly) || poly.some((v, i) => segX(p, q, v, poly[(i + 1) % poly.length]));
function losCheck(e, g) {
  const areas = ((g.scenario && g.scenario.areas) || []).filter(a => (a.features || []).some(f => f.category === 'light' || f.category === 'dense')); if (!areas.length) return;
  const polysOf = a => a.polys || [a.poly], inA = (m, a) => polysOf(a).some(pl => pipP([m.x, m.y], pl));
  const tms = e.tg.models.filter(m => Number.isFinite(m.x)); if (!tms.length || !circ(e.am) || tms.some(m => !circ(m))) return;
  const ring = m => { const pts = [[m.x, m.y]]; for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; pts.push([m.x + Math.cos(a) * (m.r || 0), m.y + Math.sin(a) * (m.r || 0)]); } return pts; };   // centro + 12 puntos del borde de la peana: cualquier línea de visión entre las peanas
  const blocked = (A, B) => { const cr = areas.filter(ar => !inA(A, ar) && !inA(B, ar)); if (!cr.length) return false; const PA = ring(A), PB = ring(B);
    for (const p of PA) for (const q of PB) if (!cr.some(ar => polysOf(ar).some(pl => polyHit(p, q, pl)))) return false; return true; };
  bump('los:checked'); if (tms.every(m => blocked(e.am, m)) && (e.am.z || 0) < 0.05 && !tms.some(m => (m.z || 0) > 0.05)) viol('ATK-LOS', `${e.am.unit && e.am.unit.name} (${e.wn}) impactó a ${e.tg.name} con todos los rayos cruzando terreno Obscuring A=${e.am.x.toFixed(1)},${e.am.y.toFixed(1)},r${e.am.r},z${e.am.z || 0} B=${tms.map(m => m.x.toFixed(1) + ',' + m.y.toFixed(1) + ',r' + m.r).join(' ')} ph=${g.phase} areas=${areas.filter(a => tms.some(m => polysOf(a).some(pl => polyHit([e.am.x, e.am.y], [m.x, m.y], pl)))).map(a => a.id + ':' + (a.features || []).map(f => f.category).join('/')).join(',')} vis=${(() => { try { return require('../terrain').unitVisible(e.am, e.tg, g.env()); } catch (x) { return 'err'; } })()}`);
}
function atkCheck(e, g) {
  const cl = x => Math.max(-1, Math.min(1, x));
  if (e.t === 'hazard') { bump('atk:hazard'); if (g.__sel && g.__sel.u === e.unit) g.__sel.hz.push(e.rolls.length); const u = e.unit, mons = U2kw, liv = (u.models || []).filter(m => !m.destroyed || true);
    const allMV = liv.length && (u.models || []).filter(m => !m.destroyed).every(m => { const k = new Set((m.keywords || []).concat(u.keywords || []).map(x => String(x).toUpperCase())); return k.has('MONSTER') || k.has('VEHICLE'); });
    if (e.rolls.length !== e.n) viol('HAZ-N', `${u.name}: ${e.rolls.length} tiradas de peligro, debían ser ${e.n}`);
    const f = e.rolls.filter(r => r + e.mod <= 2).length; if (f !== e.fails) viol('HAZ-FAIL', `${u.name}: ${f} fallos esperados (1-2), motor ${e.fails} (rolls ${e.rolls}, mod ${e.mod})`);
    if (e.mortal !== f * (allMV ? 3 : 1) && !(u.flags && u.flags.ignoreHazard)) viol('HAZ-MW', `${u.name}: ${f} fallos → ${f * (allMV ? 3 : 1)} heridas mortales esperadas, motor ${e.mortal}`);
    return; }
  if (e.t === 'hit') { bump('atk:hit');
    if (e.mod && !e.auto && e.am && e.tg) { const au = e.am.unit, ab = (e.am.weapons || []).find(w => w.name === e.wn), hasAb = /HEAVY|INDIRECT|STEALTH|BLAST|TORRENT/i.test(JSON.stringify((ab && ab.abilities) || []));   // un modificador a impactar necesita origen: efecto activo, regla de unidad, habilidad del arma o Stealth/cobertura
      const eff = (g.activeEffects || []).some(x => x.target === au || x.target === e.tg), fl = [au, e.tg].some(x => x && x.flags && Object.keys(x.flags).some(k => /hit|bs|ws|mod|cover|stealth|stationary|heavy|moved|adv|smoke|marked|target|oath|doctr|state/i.test(k) && x.flags[k])), kws = U2kw(e.tg).has('STEALTH') || U2kw(au).has('STEALTH');
      bump('atk:hitMod'); if (!eff && !fl && !hasAb && !kws && !(au.models || []).some(m => m.mods && Object.keys(m.mods).length)) viol('ATK-HITMOD', `modificador ${e.mod} a impactar sin origen (${au && au.name} → ${e.tg.name}, ${e.wn})`); }
    if (!e.auto && !e.forced) { const exp = e.roll === 1 ? 'fail' : e.roll >= e.crit ? 'crit' : (e.roll + cl(e.mod) >= e.skill ? 'hit' : 'fail');
      if (exp !== e.res && !(e.crit < 6 && e.roll >= e.crit && e.res === 'crit')) viol('ATK-HIT', `tirada ${e.roll} skill ${e.skill}+ mod ${e.mod} crit ${e.crit}: esperado ${exp}, motor ${e.res}`); }
    if (!e.melee && e.am && e.tg && U2kw(e.tg).has('LONE OPERATIVE') && !e.tg.attached && !(e.tg.flags && e.tg.flags.noLoneOp) && circ(e.am)) {   // 24.24: no visible / no objetivo de INDIRECT FIRE a más de X" (12" por defecto)
      const X = e.tg.loneRange ?? 12, d = Math.min(...e.tg.models.filter(m => !m.destroyed && Number.isFinite(m.x) && circ(m)).map(m => hd(e.am, m)), 1e9); bump('lone:checked');
      if (d < 1e8 && d > X + 1e-6 && !(g.activeEffects || []).some(x => x.target === e.tg || x.target === (e.am && e.am.unit))) viol('LONE-OP', `${e.am.unit && e.am.unit.name} (${e.wn}) atacó a ${e.tg.name} (Lone Operative ${X}") desde ${d.toFixed(1)}"`); }
    if (!e.melee && e.am && e.tg && !(e.am.unit && (U2kw(e.am.unit).has('AIRCRAFT') || (e.am.unit.flags && e.am.unit.flags.indirect))) && !U2kw(e.tg).has('AIRCRAFT') && !/INDIRECT/i.test(JSON.stringify(((e.am.weapons || []).find(w => w.name === e.wn) || {}).abilities || []))) losCheck(e, g);
    if (!e.melee && !e.auto && e.am && e.tg && typeof e.wr === 'number') { const tm = e.tg.models.filter(m => Number.isFinite(m.x)); if (tm.some(m => !circ(m))) return; if (circ(e.am) && tm.length) { const d = Math.min(...tm.map(m => hd(e.am, m))); bump('atk:range');
        const bonus = (g.activeEffects || []).filter(x => x.target === e.am.unit).reduce((t, x) => t + (x.ops || []).filter(o => o.k === 'wep.R' && typeof o.n === 'number').reduce((a, o) => a + o.n, 0), 0);   // efectos «+N" de alcance» activos sobre la unidad
        if (d > e.wr + bonus + 1e-6 && !(e.am.unit && e.am.unit.flags && (e.am.unit.flags.rangeBonus || e.am.unit.flags.indirect))) viol('ATK-RANGE', `${e.am.unit && e.am.unit.name} (${e.wn}) impactó a ${d.toFixed(1)}" con alcance ${e.wr}"+${bonus} ph=${g.phase}/t${g.turn} tgt=${e.tg.name} tm=${e.tg.location} am=${e.am.x.toFixed(1)},${e.am.y.toFixed(1)} ef:${(g.activeEffects||[]).filter(x=>x.target===e.am.unit).map(x=>x.stratagem+":"+jj(x.ops)).join("|")}`); } } }
  else if (e.t === 'wound') { bump('atk:wound');
    if (e.mod && e.am && e.tg) { const au = e.am.unit, ab = (e.am.weapons || []).find(w => w.name === e.wn), hasAb = /LANCE|ANTI|TWIN|DEVASTATING|LETHAL/i.test(JSON.stringify((ab && ab.abilities) || []));
      const eff = (g.activeEffects || []).some(x => x.target === au || x.target === e.tg), fl = [au, e.tg].some(x => x && x.flags && Object.keys(x.flags).some(k => /wound|mod|state|doctr|oath|marked|target|charg|lance|smite|curse|plague/i.test(k) && x[k] !== 0 && x.flags[k])), mm = (au.models || []).some(m => m.mods && Object.keys(m.mods).length) || (e.tg.models || []).some(m => m.mods && Object.keys(m.mods).length);
      bump('atk:woundMod'); if (!eff && !fl && !hasAb && !mm) viol('ATK-WOUNDMOD', `modificador ${e.mod} a herir sin origen (${au && au.name} → ${e.tg.name}, ${e.wn})`); } const need = (S, T) => (S >= 2 * T ? 2 : S > T ? 3 : S === T ? 4 : 2 * S <= T ? 6 : 5);
    const exp = e.roll === 1 ? 'fail' : e.roll >= e.crit ? 'crit' : (e.roll + cl(e.mod) >= need(e.S, e.T) ? 'wound' : 'fail');
    if (exp !== e.res && !(e.crit < 6 && e.roll >= e.crit && e.res === 'crit')) viol('ATK-WOUND', `tirada ${e.roll} S${e.S} T${e.T} mod ${e.mod}: esperado ${exp}, motor ${e.res}`); }
  else if (e.t === 'save') { bump('atk:save'); if (e.special) return;
    if (e.inv != null) { const own = Math.min(e.profInv == null ? 9 : e.profInv, e.profInvR != null && !e.melee ? e.profInvR : 9);   // una invulnerable mejor que la de la hoja debe venir de un efecto activo (unit.inv) o de una regla de la propia unidad
      if (e.inv < own) { const eff = (g.activeEffects || []).some(x => x.target === e.tu && (x.ops || []).some(o => /inv/i.test(o.k) || /inv/i.test(String(o.stat || '')))); bump('atk:invSrc'); if (!eff && !(e.tu.flags && Object.keys(e.tu.flags).some(k => /inv|shield|ward|aegis/i.test(k)))) viol('ATK-INV', `invulnerable ${e.inv}+ mayor que la de la hoja (${own === 9 ? 'ninguna' : own + '+'}) sin efecto activo`); } }
    const exp = e.roll !== 1 && ((e.inv != null && e.roll >= e.inv) || e.roll + e.AP >= e.Sv);
    if (exp !== e.saved) viol('ATK-SAVE', `salvación ${e.roll} Sv ${e.Sv}+ AP ${e.AP} inv ${e.inv}: esperado ${exp ? 'salvada' : 'fallida'}, motor ${e.saved ? 'salvada' : 'fallida'}`); }
  else if (e.t === 'fnp') { bump('atk:fnp'); const exp = e.rolls.filter(r => r < e.fnp).length;   // 06.xx Feel No Pain: cada herida se ignora con X+ (tirada sin modificar)
    if (!(Number.isInteger(e.fnp) && e.fnp >= 2 && e.fnp <= 6)) viol('ATK-FNP', `FNP ${e.fnp}+ fuera de rango`); if (e.rolls.length !== e.n) viol('ATK-FNP', `tiradas ${e.rolls.length} ≠ heridas ${e.n}`); if (e.lost !== exp) viol('ATK-FNP', `FNP ${e.fnp}+ tiradas ${e.rolls.join(',')}: heridas perdidas esperadas ${exp}, motor ${e.lost}`); }
  else if (e.t === 'dmg') { bump('atk:dmg'); if (!Number.isInteger(e.D) || e.D < 0) viol('ATK-DMG', `daño inválido ${e.D} (${e.formula})`);
    const f = /^(\d+)$/.exec(e.formula); if (f && e.D > +f[1] + 3) viol('ATK-DMG', `daño ${e.D} con característica ${e.formula}`);
    const d = /^D(3|6)([+-]\d+)?$/i.exec(e.formula); if (d && e.D > +d[1] + (d[2] ? +d[2] : 0) + 3) viol('ATK-DMG', `daño ${e.D} con característica ${e.formula}`); }
}

(async () => {
  const t0 = Date.now(); let played = 0;
  for (let i = 1; i <= GAMES; i++) {
    if (ONLY && i !== ONLY) continue; curGame = i; const seed = SEED0 + i - 1; const t1 = Date.now();
    try { const c = await oneGame(seed); if (c) { played++; console.log(`partida ${i} seed ${seed}: ${c.slugs.join(' vs ')} | ${c.dsel.map(d => d.join('+') || '-').join(' vs ')} | ${c.lay} | R${c.round} vivos ${c.alive} PV ${c.vp} | ${((Date.now() - t1) / 1000).toFixed(1)}s${(Date.now() - t1) > 60000 ? ' SLOW' : ''}`); } else console.log(`partida ${i}: ejército vacío, omitida`); }
    catch (e) { if (process.env.STACK) console.log(e.stack); viol('CRASH', `${e.message.split('\n')[0]} @ ${(e.stack || '').split('\n').slice(1,4).join(' | ')}`.slice(0, 400)); console.log(`partida ${i} seed ${seed}: CRASH ${e.message.split('\n')[0]}`); }
  }
  console.log('Cobertura (eventos evaluados):', JSON.stringify(CNT));
  const rep = {}; for (const [k, v] of VIOL) rep[k] = v;
  console.log(`\n=== Informe: ${played} partidas, ${((Date.now() - t0) / 1000).toFixed(0)}s ===`);
  if (!VIOL.size) console.log('Sin violaciones.'); else for (const [k, v] of VIOL) console.log(`${k}: ${v.n}\n   ` + v.ex.join('\n   '));
  if (global.__kwtrap) { console.log('KWTRAP (lecturas de m.keywords fuera de modelKw; contador = con u.keywords no vacío):'); Object.entries(global.__kwtrap).sort((a,b)=>b[1]-a[1]).forEach(([k,v])=>console.log('  ',k,v)); }
  fs.writeFileSync(path.join(__dirname, 'main_audit_report.json'), JSON.stringify(rep, null, 1));
})();
