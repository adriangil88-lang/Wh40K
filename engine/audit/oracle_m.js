// Oráculo M — misiones de Boarding Actions 11e: partidas IA vs IA en las 15 misiones; invariantes de PV, Entry Zones y primer turno.
const W = require('../index'), R = require('../roster'), N = require('../net'), { AI } = require('../ai');
const D = require('../../app/www/data/board_layouts.json'), db = R.loadDB();
const GAMES = +process.argv[2] || 2, SEED0 = +process.argv[3] || 1, LIMIT = 500;
const VIOL = new Map(), CNT = {}; let cur = 0; const bump = k => { CNT[k] = (CNT[k] || 0) + 1; }; const viol = (id, msg) => { const e = VIOL.get(id) || { n: 0, ex: [] }; e.n++; if (e.ex.length < 4) e.ex.push(`g${cur}: ${msg}`); VIOL.set(id, e); };
const rng0 = s => () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
const alive = u => u.models.filter(m => !m.destroyed && m.wounds > 0 && m.onBattlefield !== false);
const kw = m => new Set([...(m.keywords || []), ...((m.unit && m.unit.keywords) || [])].map(k => String(k).toUpperCase()));
const FACS = ['space-marines', 'orks', 'necrons', 'tyranids', 'astra-militarum', 'chaos-space-marines'];
function army(slug, rng) {
  const pool = db.filter(u => u.slug === slug && !u.legends && u.points && u.role !== 'LEADER' && !(u.keywords || []).some(k => /^(aircraft|fortification|vehicle|monster)$/i.test(k)));
  const out = []; let pts = 0, tries = 0;
  while (pts < LIMIT * 0.9 && tries++ < 300 && pool.length) { const u = pool[Math.floor(rng() * pool.length)]; let sz, c; try { sz = R.sizeRange(u); c = R.unitCost(u, sz.min, 1); } catch (e) { continue; } if (!c || pts + c > LIMIT) continue; pts += c; out.push({ name: u.name, count: sz.min }); }
  return { list: out };
}
// Segmento-segmento (inclusivo) independiente
const o3 = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
const crosses = (a, b, c, d) => { const d1 = o3(a, b, c), d2 = o3(a, b, d), d3 = o3(c, d, a), d4 = o3(c, d, b); return d1 * d2 < 0 && d3 * d4 < 0; };
async function oneGame(seed) {
  const rng = rng0(seed * 7919 + 3), slugs = [FACS[Math.floor(rng() * FACS.length)], FACS[Math.floor(rng() * FACS.length)]], arm = slugs.map(s => army(s, rng)); if (arm.some(a => a.list.length < 2)) return;
  const BM = require('../boarding_missions'), keys = Object.keys(BM.MISSIONS), key = keys[seed % keys.length], lay = Object.keys(D)[0], init = N.makeInit({ lists: arm.map(a => a.list), layout: lay, seed, first: seed % 2, maxRounds: 5, dets: slugs.map(sl => { const c = require('../boarding_detachments_11e.json').filter(x => x.faction === sl); return c.length ? [{ detachment: c[Math.floor(rng() * c.length)].name, faction: sl }] : []; }), edition: '11e', boardingMission: key });
  const ais = [new AI(0, {}, { rng }), new AI(1, {}, { rng })]; const g = N.createGame(init, { W, db, D, ask: null, notify: null }); const hs = ais.map(a => a.handler(g));
  const sc = g.scenario; require('../unit').setBoardingScenario(sc); g.askFn = async (k, p, pl, d) => hs[p](k, p, pl, d); g.showTables = false; g.pointsLimit = [LIMIT, LIMIT];
  ais.forEach(a => a.startBattle && a.startBattle(g)); bump(key);
  const M = g.mission; if (!M || M.baKey !== key) viol('M-INST', `misión ${key} no instalada`);
  g.on('endOfPhase', async (gg, ph, p) => { for (const u of gg.units) if (u.location === 'battlefield') for (const m of alive(u)) if (!(Number.isFinite(m.x) && Number.isFinite(m.y))) viol('M-NANPOS', `${key}: ${u.name} r${gg.round} ${ph} x=${m.x} y=${m.y}`); for (const q of [0, 1]) { if (M.vp[q] > 90 || M.vp[q] < 0) viol('M-CAP', `${key}: VP ${M.vp[q]} fuera de 0–90`); if (!Number.isFinite(M.vp[q])) viol('M-NAN', key); } });
  for (const a of ais) { const o = a.pick.bind(a); a.pick = function (k, opts, lab, pr) { if (k === 'destEnemy') { const bad = opts.filter(x => !(pr(x) > -Infinity)); if (bad.length === opts.length) console.log('PICKNULL', opts.map(x => x.name + ':' + pr(x) + ':' + x.models.map(m => [m.x, m.y, m.onBattlefield, m.destroyed].join('/')).join(';')).join(' || ')); } return o(k, opts, lab, pr); }; }
  if (process.env.PROGRESS) { const t0 = Date.now(); g.on('endOfPhase', async (gg, ph, p) => console.log('PROGRESS r' + gg.round + ' p' + p + ' ' + ph + ' ' + Math.round((Date.now() - t0) / 1000) + 's')); }
  await g.setupBattle(seed % 2); if (process.env.DBG) { for (const a of g.units) for (const b of g.units) if (a.owner !== b.owner && a.location === 'battlefield' && b.location === 'battlefield') { const d = g.unitDist(a, b); if (!(d >= 0)) console.log('NaN dist', a.name, b.name, d); } } if (process.env.DBG2) console.log(g.units.map(u => u.name + ':' + u.location + ':' + u.models.map(m => m.onBattlefield).join('')).join(' | ')), console.log(JSON.stringify(g.units.map(u => [u.name, u.owner, String(u.location && u.location.name || u.location), alive(u).slice(0, 1).map(m => [m.x, m.y])])), JSON.stringify(sc.entryZones.map(z => [z.id, z.role, z.owner]))); await g.playBattle();
  const att = M.attacker; if (att == null) viol('M-ATT', 'sin Atacante asignado');
  for (const z of sc.entryZones) if (z.owner == null && !['underdog','furnaceControl'].includes(z.role)) viol('M-EZ', `${key}: EZ ${z.id} (${z.role}) sin dueño`);
  for (const q of [0, 1]) { const sum = M.log.filter(e => e.p === q).reduce((a, e) => a + e.vp, 0); if (key !== 'PULL_THEIR_TEETH' && Math.min(90, Math.max(0, sum)) !== M.vp[q]) viol('M-SUM', `${key}: J${q + 1} registro ${sum} ≠ ${M.vp[q]}`); }
  if (['PULL_THEIR_TEETH', 'STRONGROOMS', 'JAILBREAK', 'VOID_THE_SHIP', 'POWER_THE_GENERATORS', 'CORRUPT_THE_MACHINE_SPIRIT'].includes(key) && att != null) { const exp = ['PULL_THEIR_TEETH', 'STRONGROOMS', 'JAILBREAK'].includes(key) ? att : 1 - att; if (g.first !== exp) viol('M-FIRST', `${key}: primer turno J${g.first + 1}, esperado J${exp + 1}`); }
  bump('vp' + (M.vp[0] + M.vp[1] > 0 ? '>0' : '=0'));
}
(async () => { for (cur = 0; cur < GAMES; cur++) { try { await oneGame(SEED0 + cur); } catch (e) { viol('M-CRASH', String(e.stack || e).split("\n").slice(0, 9).join(' | ')); } }
  console.log('cobertura:', JSON.stringify(CNT)); let n = 0; for (const [k, v] of VIOL) { n += v.n; console.log(`VIOL ${k} x${v.n}: ${v.ex.join(' ;; ')}`); } console.log(n ? `ORÁCULO M: ${n} violaciones` : 'ORÁCULO M OK'); process.exit(n ? 1 : 0); })();
