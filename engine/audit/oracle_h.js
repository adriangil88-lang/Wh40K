// Oráculo H — Boarding Actions 11e (independiente del motor). Partidas IA vs IA en un tablero con Walls/Hatchways/Entry Zones;
// comprueba tras cada fase invariantes del texto literal (docs/literal/boarding_actions_11e_wahapedia.txt). Uso: node audit/oracle_h.js <partidas> <semilla>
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
  const lay = Object.keys(D)[seed % Object.keys(D).length], init = N.makeInit({ lists: arm.map(a => a.list), layout: lay, seed, first: seed % 2, maxRounds: 5, dets: [[], []], edition: '11e' });
  const ais = [new AI(0, {}, { rng }), new AI(1, {}, { rng })]; const g = N.createGame(init, { W, db, D, ask: null, notify: null }); const hs = ais.map(a => a.handler(g));
  const sc = g.scenario; Object.assign(sc, { boarding: true, board: { w: 44, h: 30 }, areas: [], objectives: [{ id: 'o1', x: 22, y: 15, name: 'Centro' }],
    walls: [{ x1: 14, y1: 0, x2: 14, y2: 11 }, { x1: 14, y1: 19, x2: 14, y2: 30 }, { x1: 30, y1: 0, x2: 30, y2: 11 }, { x1: 30, y1: 19, x2: 30, y2: 30 }],
    hatchways: [{ id: 'hA', open: false, x1: 14, y1: 11, x2: 14, y2: 19 }, { id: 'hB', open: true, x1: 30, y1: 11, x2: 30, y2: 19 }],
    entryZones: [{ id: 'z0', owner: 0, x: 0, y: 6, w: 8, h: 18 }, { id: 'z1', owner: 1, x: 36, y: 6, w: 8, h: 18 }] });
  require('../unit').setBoardingScenario(sc); g.boardingInstall();
  g.askFn = async (k, p, pl, d) => hs[p](k, p, pl, d); g.showTables = false; g.pointsLimit = [LIMIT, LIMIT];
  ais.forEach(a => a.startBattle && a.startBattle(g));
  const n0 = new Map();
  { const ss = g.snapShoot; g.snapShoot = async function (u, p, o) { if (o && o.boarding) bump('overwatch'); return ss.call(this, u, p, o); }; const tm = g.tacticalManoeuvres; g.tacticalManoeuvres = async function (p) { const r = await tm.call(this, p); for (const u of this.units) if (u.owner === p && this.tf(u).tacticalManoeuvre) bump('manoeuvre:' + this.tf(u).tacticalManoeuvre); return r; }; }
  g.on('endOfPhase', async (gg, ph, p) => {
    for (const u of gg.units) if (u.location === 'battlefield') for (const m of alive(u)) {
      if (require('../unit').modelKw(m).includes('FLY')) viol('H-FLY', `${u.name} conserva FLY`);
      if (m.prof.M > 9) viol('H-M9', `${u.name} M=${m.prof.M} > 9"`);
      for (const w of sc.walls) { const dx = w.x2 - w.x1, dy = w.y2 - w.y1, l2 = dx * dx + dy * dy, t = Math.max(0, Math.min(1, ((m.x - w.x1) * dx + (m.y - w.y1) * dy) / l2)); if (Math.hypot(m.x - (w.x1 + t * dx), m.y - (w.y1 + t * dy)) < m.r - 0.05) viol('H-WALL', `${u.name} solapa un Wall en (${m.x.toFixed(1)},${m.y.toFixed(1)})`); }
    }
    if (ph === 'shooting' || ph === 'charge') for (const u of gg.units) { const f = gg.tf(u); if (u.owner === p && f.tacticalManoeuvre && (ph === 'shooting' ? f.shot : f.charged)) viol('H-TACT', `${u.name} (${f.tacticalManoeuvre}) ${ph === 'shooting' ? 'dispara' : 'carga'} tras una maniobra táctica`); if (u.owner === p && f.tacticalManoeuvre && (f.advanced || f.fellBack)) viol('H-TACT-ELIG', `${u.name} hizo ${f.advanced ? 'Advance' : 'Fall Back'} y recibió maniobra`); }
    for (const o of sc.objectives) if (o.secured != null && o.controller == null) viol('H-SEC', 'objetivo Secured sin controlador');
    for (const u of gg.units) if ((u.components || []).some(c => c.role === 'bodyguard' && !c.virtual) ) viol('H-LEAD', `${u.name} tiene Leader unido`);
    // tamaños: ninguna unidad empieza con 10 (se dividen)
    if (gg.round === 1 && ph === 'command') for (const u of gg.units) if ((u.startingStrength || 0) === 10 && u.location !== 'gone') viol('H-SPLIT', `${u.name} tiene ${u.startingStrength} modelos`);
    // una Entry Zone: nunca dos unidades enemigas... (no aplicable); Deep Strike: máx 1 unidad por turno
  });
  g.on('unitSetUp', async (gg, u, p) => { bump('setUp'); if (gg.phase === 'movement' && gg.round >= 1) { const z = sc.entryZones.filter(z => z.owner === p); const inZ = z.some(zz => alive(u).every(m => m.x - m.r >= zz.x - 0.3 && m.x + m.r <= zz.x + zz.w + 0.3 && m.y - m.r >= zz.y - 0.3 && m.y + m.r <= zz.y + zz.h + 0.3)); if (!inZ) { const k = gg.round + ':' + gg.turn; (gg._hDeep ||= {})[p + k] = (gg._hDeep[p + k] || 0) + 1; if (gg.round < 2) viol('H-DS-ROUND', `${u.name} Deep Strike en ronda ${gg.round}`); if (gg._hDeep[p + k] > 1) viol('H-DS-ONE', `más de una unidad Deep Strike en el turno ${gg.turn}`); } } });
  await g.setupBattle(0); await g.playBattle();
  for (const u of g.units) if (u.location === 'reserves' && g.round > 3) viol('H-RES', `${u.name} sigue en reservas tras la ronda 3`);
}
(async () => { for (cur = 0; cur < GAMES; cur++) { try { await oneGame(SEED0 + cur); } catch (e) { viol('H-CRASH', String(e.stack || e).split('\n').slice(0, 3).join(' | ')); } }
  console.log('cobertura:', JSON.stringify(CNT)); let n = 0; for (const [k, v] of VIOL) { n += v.n; console.log(`VIOL ${k} x${v.n}: ${v.ex.join(' ;; ')}`); } console.log(n ? `ORÁCULO H: ${n} violaciones` : 'ORÁCULO H OK'); process.exit(n ? 1 : 0); })();
