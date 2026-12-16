'use strict';
// Boarding Actions 11e — las 15 misiones (9 simétricas + 6 asimétricas). Geometría (Walls, Hatchways, Entry Zones, objetivos, regiones) leída
// de los mapas oficiales por tools/extract_boarding_maps.py (engine/boarding_maps_11e.json); reglas y Victory points del texto literal
// (docs/literal/boarding_actions_11e_wahapedia.txt). Máx. 90 VP de objetivos por jugador.
const U = require('./unit'), T = require('./terrain');
const MAPS = require('./boarding_maps_11e.json');
const MISSIONS = {
  ACCESS_JUNCTION_PRIMUS: { n: 11, name: 'Access Junction Primus', sym: true },
  DECK_SWEEPERS: { n: 12, name: 'Deck Sweepers', sym: true },
  THE_PIPELINE: { n: 13, name: 'The Pipeline', sym: true },
  POWER_STRUGGLE: { n: 21, name: 'Power Struggle', sym: true },
  DEATH_IN_THE_DARK: { n: 22, name: 'Death in the Dark', sym: true },
  HULL_BREACH: { n: 23, name: 'Hull Breach', sym: true },
  CONTROL_CENTRE: { n: 31, name: 'Control Centre', sym: true },
  THE_FURNACE: { n: 32, name: 'The Furnace', sym: true },
  RAD_LEAK: { n: 33, name: 'Rad Leak', sym: true },
  VOID_THE_SHIP: { n: 1, name: 'Void the Ship', sym: false },
  PULL_THEIR_TEETH: { n: 2, name: 'Pull Their Teeth', sym: false },
  STRONGROOMS: { n: 3, name: 'Strongrooms', sym: false },
  JAILBREAK: { n: 4, name: 'Jailbreak', sym: false },
  POWER_THE_GENERATORS: { n: 5, name: 'Power the Generators', sym: false },
  CORRUPT_THE_MACHINE_SPIRIT: { n: 6, name: 'Corrupt the Machine Spirit', sym: false } };
const byD33 = n => Object.keys(MISSIONS).find(k => MISSIONS[k].sym && MISSIONS[k].n === n), byD6 = n => Object.keys(MISSIONS).find(k => !MISSIONS[k].sym && MISSIONS[k].n === n);
const BW = 27.7, BH = 23.9;

// ---- escenario ----
function scenarioFor(key) {
  const m = MAPS[key]; if (!m) throw new Error('Misión Boarding Actions desconocida: ' + key);
  const walls = m.walls.map(w => ({ x1: w[0], y1: w[1], x2: w[2], y2: w[3] }));
  const sep = key === 'POWER_THE_GENERATORS';
  if (sep) { for (const y of [BH, BH + 4]) walls.push({ x1: 0, y1: y, x2: BW, y2: y }); }   // dos niveles: sin camino ni visibilidad entre tableros (solo por Change Level)
  const sc = { areas: [], objectives: m.objectives.map(o => ({ id: o.id, name: (o.label || o.kind || 'Objetivo') + ' ' + o.id, x: o.x, y: o.y, label: o.label, kind: o.kind })), board: { w: m.size.w, h: m.size.h }, boarding: true, baMission: key, walls,
    hatchways: m.hatchways.map(h => ({ ...h })), entryZones: m.entryZones.map((z, i) => ({ id: 'z' + (i + 1), role: z.role, x: z.x, y: z.y, w: z.w, h: z.h, owner: null })), regions: m.regions || {}, compartments: m.compartments || null, powerLinks: m.powerLinks || null, airlocks: m.airlocks || null };
  if (sep) sc.levels = 2;
  for (const h of sc.hatchways) if (sc.airlocks && sc.airlocks.includes(h.id)) h.airlock = true;
  return sc;
}

// ---- ayudantes de partida ----
const pts = u => (u.points != null ? u.points : (u.pts || 0));
const gone = u => u.destroyed || U.alive(u).length === 0 || u.location === 'gone';
const destroyedPts = (g, owner) => g.units.filter(u => u.owner === owner && gone(u)).reduce((s, u) => s + pts(u), 0);
const ctl = (g, p) => (g.scenario.objectives || []).filter(o => !o.removed && o.controller === p);
const warlordDead = (g, p) => { const w = g.players[p].warlord; if (w) return !!(w.destroyed || !w.onBattlefield && w.unit && (w.unit.location === 'gone' || w.destroyed)); const u = g.players[p].warlordUnit; return !!(u && gone(u)); };
function add(g, p, n, text) { const M = g.mission; if (!n) return; M.raw[p] += n; M.vp[p] = Math.min(90, Math.max(0, M.raw[p])); M.log.push({ round: g.round, p, text, vp: n }); return g.notify(`Misión ${M.name}: ${n > 0 ? '+' : ''}${n} PV (${text})`, p); }
const sub = (g, p, n) => { const M = g.mission; M.raw[p] = Math.max(0, M.raw[p] - n); M.vp[p] = Math.min(90, M.raw[p]); };

// progresivo estándar: «5VP por cada condición» al final de la fase de Mando de cada jugador
function progressive(g, spec) {
  const inR = r => spec.rounds === 'all' || spec.rounds.includes(r) || (spec.round5 && r === 5);
  const score = async p => { g.updateObjectives(); let n = 0; const done = []; for (const [txt, f] of spec.conds) if (f(g, p)) { n++; done.push(txt); } if (n) await add(g, p, 5 * n, `${spec.name}: ${done.join(' + ')}`); };
  g.on('endOfPhase', async (gg, ph, p) => { if (ph !== 'command' || !inR(gg.round)) return; if (spec.round5 && gg.round === 5 && p !== gg.first) return; await score(p); });
  if (spec.round5) g.on('missionEndOfTurn', async (gg, p) => { if (gg.round === 5 && p !== gg.first) await score(p); });
}
const C1 = ['controlas 1 o más objetivos', (g, p) => ctl(g, p).length >= 1], C2 = ['controlas 2 o más', (g, p) => ctl(g, p).length >= 2], CM = ['controlas más que el rival', (g, p) => ctl(g, p).length > ctl(g, 1 - p).length];
const labelled = (lb, n) => (g, p) => ctl(g, p).filter(o => o.label === lb).length >= n;
const headKill = (g, vp) => g.on('endOfBattle', async gg => { for (const p of [0, 1]) if (warlordDead(gg, 1 - p)) await add(gg, p, vp, 'Cut off the Head: WARLORD enemigo destruido'); });
const purgeTable = t => { let v = 0; for (const [min, pv] of t) if (min <= 0) v = pv; return v; };
const tableVP = (x, rows) => { let v = 0; for (const [min, pv] of rows) if (x >= min) v = pv; return v; };

// ---- instalación ----
function install(g) {
  const key = g.scenario.baMission, def = MISSIONS[key]; if (!def) return;
  const M = g.mission = { vp: [0, 0], raw: [0, 0], primary: def.name, name: def.name, secondary: [], log: [], destroyedThisTurn: [], destroyedPrevTurn: [], snapCtl: [new Set(), new Set()], markers: [], turnFlags: [], manual: new Set(), baKey: key };
  if (!g._init) { g._init = true; g.initDefaults(); }
  const sc = g.scenario, R = MISSION_RULES[key]; M.rules = R; if (R.setup) R.setup(g, M, sc); if (R.install) R.install(g, M, sc);
}
// Underdog: ≥30 puntos menos que el rival; +1PC (o la Underdog Entry Zone en Deck Sweepers)
async function underdog(g, M) {
  M.underdogDone = true; const P = [0, 1].map(p => g.units.filter(u => u.owner === p).reduce((s, u) => s + (u._origPts != null ? u._origPts : pts(u)), 0));
  if (Math.abs(P[0] - P[1]) < 30) return; const p = P[0] < P[1] ? 0 : 1; M.underdog = p;
  if (M.rules.underdogEZ) { g.scenario.entryZones.filter(z => z.role === 'underdog').forEach(z => { z.owner = p; z.underdog = true; }); await g.notify(`J${p + 1} es el Underdog (${P[p]} vs ${P[1 - p]} puntos): puede usar la Underdog Entry Zone al desplegar.`, p); }
  else { g.players[p].cp = (g.players[p].cp || 0) + 1; await g.notify(`J${p + 1} es el Underdog (${P[p]} vs ${P[1 - p]} puntos): empieza la batalla con 1PC adicional.`, p); }
}
// Asignación de Entry Zones y primer turno (se llama desde setupBattle)
async function assign(g, attacker) {
  const sc = g.scenario, M = g.mission; if (!M) return; M.attacker = attacker;
  for (const z of sc.entryZones) { if (z.role === 'attacker') z.owner = attacker; else if (['defender', 'patrol', 'guard', 'backup'].includes(z.role)) { z.owner = 1 - attacker; } else if (z.role === 'underdog') z.owner = null; }
  if (M.rules.assign) await M.rules.assign(g, M, sc, attacker);
  const ft = firstTurn(g, attacker); if (ft != null) { g.first = ft; g.active = ft; }
  if (!M.underdogDone) await underdog(g, M);
}
function firstTurn(g, attacker) { const M = g.mission; return M && M.rules.first ? (M.rules.first === 'attacker' ? attacker : 1 - attacker) : null; }
const roll = g => g.dice.d6();
const mw = async (g, u, n) => { await require('./attack').mortalWoundsA(g.ctx(), u, n); await g.flushDestroyed(); };

const touchR = (m, r) => Math.hypot(Math.max(r.x1 - m.x, 0, m.x - r.x2), Math.max(r.y1 - m.y, 0, m.y - r.y2)) <= (m.r || 0) + 1e-9;
const ptIn = (x, y, rs) => rs.some(r => x >= r.x1 - 1e-9 && x <= r.x2 + 1e-9 && y >= r.y1 - 1e-9 && y <= r.y2 + 1e-9);
const basePts = m => { const r = m.r || 0, o = [[m.x, m.y]]; for (let k = 0; k < 8; k++) o.push([m.x + r * Math.cos(k * Math.PI / 4), m.y + r * Math.sin(k * Math.PI / 4)]); return o; };
const wholeU = (m, rs) => basePts(m).every(([x, y]) => ptIn(x, y, rs));
const regs = (sc, n) => (sc.regions || {})[n] || [];
const mTouch = (sc, n, m) => regs(sc, n).some(r => touchR(m, r)), mWhole = (sc, n, m) => wholeU(m, regs(sc, n));
const uWithin = (sc, n, u) => U.alive(u).some(m => mTouch(sc, n, m)), uWholly = (sc, n, u) => U.alive(u).length > 0 && U.alive(u).every(m => mWhole(sc, n, m));
const cptIn = (sc, name, x, y) => { const c = sc.compartments && sc.compartments[name]; if (!c) return false; const yy = Math.round(y / c.res) * c.res; return c.runs.some(r => Math.abs(r[0] - yy) < 1e-6 && x >= r[1] - c.res / 2 && x <= r[2] + c.res / 2); };
const mInC = (sc, name, m) => basePts(m).some(([x, y]) => cptIn(sc, name, x, y)), uInC = (sc, name, u) => U.alive(u).some(m => mInC(sc, name, m));
const hatchInC = (sc, name, h) => { const mx = (h.x1 + h.x2) / 2, my = (h.y1 + h.y2) / 2, dx = h.x2 - h.x1, dy = h.y2 - h.y1, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l; return [-0.8, 0.8, 0].some(k => cptIn(sc, name, mx + nx * k, my + ny * k)); };
const rectOf = r => ({ x: r.x1, y: r.y1, w: r.x2 - r.x1, h: r.y2 - r.y1 });
const wholeRect = (z, m) => m.x - m.r >= z.x - 1e-9 && m.x + m.r <= z.x + z.w + 1e-9 && m.y - m.r >= z.y - 1e-9 && m.y + m.r <= z.y + z.h + 1e-9;
// colocación a elección del jugador dentro de una zona; si no hay plan válido, empaquetado hacia el centro
async function placeIn(g, p, u, test, centreRect) {
  for (let t = 0; t < 8; t++) { const plan = await g.ask('setUpUnit', p, { unit: u, kind: 'deploy' }, () => null); if (!plan) break;
    const r = g.validateSetUp(u, plan, { each: m => (test(m) ? null : 'Debe quedar totalmente dentro de la zona que fija la misión'), ez: false, deploy: true }); if (r.ok) { u.location = 'battlefield'; return true; } }
  const R = g.ezCentrePlan(u, centreRect); for (const q of R.models) { const m = u.models.find(x => x.id === q.id); m.x = q.x; m.y = q.y; m.onBattlefield = true; } u.location = 'battlefield'; return U.alive(u).every(test);
}
const toughOf = u => { const m = U.alive(u)[0]; return m ? m.prof.T : 0; };
const addStat = (u, k, d) => { for (const m of U.alive(u)) if (typeof m.prof[k] === 'number') m.prof = { ...m.prof, [k]: m.prof[k] + d }; };

const MISSION_RULES = {
  ACCESS_JUNCTION_PRIMUS: { install(g) {
    progressive(g, { name: 'Capture the Junction', rounds: 'all', conds: [C1, C2, CM] });
    g.on('endOfBattle', async gg => { for (const p of [0, 1]) { const d = destroyedPts(gg, 1 - p); const n = (d >= 125) + (d >= 250) + (d >= 375); if (n) await add(gg, p, 15 * n, `Purge the Ship: ${d} puntos enemigos destruidos`); } }); } },
  DECK_SWEEPERS: { underdogEZ: true, install(g) {
    progressive(g, { name: 'Take and Hold', rounds: [2, 3, 4], round5: true, conds: [C1, CM] });
    g.on('endOfBattle', async gg => { gg.updateObjectives(); for (const p of [0, 1]) { const n = ctl(gg, p).length; if (n) await add(gg, p, 15 * n, `Sweep the Decks: ${n} objetivo(s)`); } }); } },
  THE_PIPELINE: { install(g) { progressive(g, { name: 'Regulate the Flow', rounds: [2, 3, 4], round5: true, conds: [C1, C2, CM, ['controlas los dos objetivos A', labelled('A', 2)], ['controlas los dos objetivos B', labelled('B', 2)]] }); } },
  POWER_STRUGGLE: { install(g, M, sc) {
    const linked = (gg, p) => { const own = new Set(ctl(gg, p).map(o => o.id)); return (sc.powerLinks || []).some(([a, b]) => own.has(a) && own.has(b)); };
    progressive(g, { name: 'Power Network', rounds: [2, 3, 4], round5: true, conds: [C1, C2, CM, ['2 objetivos enlazados por Power Lines', linked]] }); headKill(g, 10); } },
  DEATH_IN_THE_DARK: { install(g, M, sc) {
    M.lightsOff = { 'Lighting Area 1': false, 'Lighting Area 2': false };
    const off = u => Object.keys(M.lightsOff).some(a => M.lightsOff[a] && uWholly(sc, a, u));
    g.baLights = (a, t) => { if (!(off(a) || off(t))) return null; return g.unitDist(a, t) > 9 + 1e-9 ? { blocked: true } : { hit: -1 }; };
    g.baChargeBlocked = (u, e) => (off(u) || off(e)) && g.unitDist(u, e) > 9 + 1e-9;
    g.baChargeMod = (u, ts) => (ts || []).some(t => (off(u) || off(t)) && g.unitDist(u, t) <= 9 + 1e-9) ? -1 : 0;
    g.on('endOfPhase', async (gg, ph, p) => { if (ph !== 'movement') return; for (const a of Object.keys(M.lightsOff)) { const r = roll(gg); M.lightsOff[a] = r <= 3; await gg.notify(`Lights Out (${a}): D6 = ${r} → ${r <= 3 ? 'las luces se apagan hasta el final del turno' : 'las luces siguen encendidas'}.`, p); } });
    g.on('endOfTurn', async () => { for (const a of Object.keys(M.lightsOff)) M.lightsOff[a] = false; });
    progressive(g, { name: 'Lock It Down!', rounds: [2, 3, 4], round5: true, conds: [C1, C2, CM] });
    g.on('endOfBattle', async gg => { gg.updateObjectives(); for (const p of [0, 1]) for (const a of ['Lighting Area 1', 'Lighting Area 2']) { const os = sc.objectives.filter(o => ptIn(o.x, o.y, regs(sc, a))); if (os.length && os.every(o => o.controller === p)) await add(gg, p, 15, `Seek Sanctuary: ${a}`); } }); } },
  HULL_BREACH: { install(g, M, sc) {
    M.vented = null; M.downloaded = new Set(); M.pend = []; M.dlUsed = {};
    g.on('startOfRound', async gg => { M.vented = null; if (gg.round < 2) return; const att = M.attacker ?? 0, r = roll(gg); await gg.notify(`Deadly Decompression: el Atacante tira D6 = ${r} (3+).`, att); if (r < 3) return;
      const d = roll(gg), name = 'Compartment ' + d; M.vented = name; await gg.notify(`Deadly Decompression: el Defensor tira D6 = ${d}: ${name} queda venteado al vacío hasta el final de la ronda.`, 1 - att);
      for (const h of sc.hatchways) if (h.open && hatchInC(sc, name, h)) h.open = false;
      for (const u of gg.units.slice()) if (u.location === 'battlefield' && U.alive(u).length && uInC(sc, name, u)) { const w = Math.ceil(roll(gg) / 2); await gg.notify(`Deadly Decompression: ${u.name} sufre ${w} herida(s) mortal(es).`, u.owner); await mw(gg, u, w); } });
    g.on('endOfRound', async () => { M.vented = null; });
    g.baApBonus = m => !!(M.vented && mInC(sc, M.vented, m));
    g.baOnMoveType = async (u, type, p) => { if (!M.vented || !/^(normal|advance)$/.test(type) || !uInC(sc, M.vented, u)) return; addStat(u, 'M', -1); (u._hbM ||= []).push(g.turn); await g.notify(`Deadly Decompression: ${u.name} resta 1" a su Movimiento este turno.`, p); };
    g.on('endOfTurn', async gg => { for (const u of gg.units) if (u._hbM && u._hbM.length) { for (const t of u._hbM) addStat(u, 'M', 1); u._hbM = []; } });
    g.baMissionManoeuvres = (u, p) => (M.dlUsed[g.turn + ':' + p] ? [] : g.objectivesInRange(u).some(o => o.controller === p && !M.downloaded.has(o.id)) ? ['Download Data'] : []);
    g.baManoeuvreSet = async (u, p, mode) => { if (mode !== 'Download Data') return; const o = g.objectivesInRange(u).filter(x => x.controller === p && !M.downloaded.has(x.id)); const t = o.length > 1 ? await g.ask('selectObjective', p, { options: o }, () => o[0]) : o[0]; M.pend.push({ p, unit: u, obj: o.includes(t) ? t : o[0] }); M.dlUsed[g.turn + ':' + p] = true; };
    g.on('startOfCommand', async (gg, p) => { for (const q of M.pend.filter(x => x.p === p)) { M.pend.splice(M.pend.indexOf(q), 1); gg.updateObjectives(); if (!q.unit.flags.battleShocked && U.alive(q.unit).length && gg.objectivesInRange(q.unit).includes(q.obj)) { M.downloaded.add(q.obj.id); await add(gg, p, 15, `Data Retrieval: datos descargados de ${q.obj.name}`); } } });
    progressive(g, { name: 'Temporary Stabilisation', rounds: [2, 3, 4], round5: true, conds: [C1, C2, CM] }); } },
  CONTROL_CENTRE: { install(g, M, sc) {
    progressive(g, { name: 'Secure at All Costs', rounds: [2, 3, 4], round5: true, conds: [C1, C2, CM, ['controlas el objetivo A', labelled('A', 1)]] }); headKill(g, 10);
    g.on('startOfCommand', async (gg, p) => { gg.updateObjectives(); const B = sc.objectives.find(o => o.label === 'B'); if (!B || B.controller !== p) return; const us = gg.units.filter(u => u.owner === p && u.location === 'battlefield' && U.alive(u).length && !u.flags.battleShocked && gg.objectivesInRange(u).includes(B)); if (!us.some(u => !gg.engaged(u))) return;
      if (!(await gg.ask('unlockOverrides', p, { objective: B }, () => true))) return; for (const h of sc.hatchways) h.open = true; await gg.notify('Unlock Overrides: se abren todos los Hatchways del campo.', p); }); } },
  THE_FURNACE: { install(g, M, sc) {
    sc.objectives.forEach(o => { o.inFurnace = ptIn(o.x, o.y, regs(sc, 'Furnace')); if (o.inFurnace) o.secureAny = true; });
    const zones = sc.entryZones.filter(z => z.role === 'furnaceControl'), inCtl = u => U.alive(u).some(m => zones.some(z => touchR(m, { x1: z.x, y1: z.y, x2: z.x + z.w, y2: z.y + z.h })));
    g.baMissionManoeuvres = (u, p) => (!(M.burn ||= {})[g.turn + ':' + p] && inCtl(u) ? ['Turn on the Burners'] : []);
    g.baManoeuvreSet = async (u, p, mode) => { if (mode === 'Turn on the Burners') { (M.burn ||= {})[g.turn + ':' + p] = true; M.burning = g.turn; } };
    g.on('endOfTurn', async gg => { if (M.burning !== gg.turn) return; M.burning = null;
      for (const u of gg.units.slice()) { if (u.location !== 'battlefield' || !U.alive(u).length || !uWithin(sc, 'Furnace', u)) continue; let w = 0; for (const m of U.alive(u)) if (roll(gg) >= 4) w++; w = Math.min(3, w); if (w) { await gg.notify(`Turn on the Burners: ${u.name} sufre ${w} herida(s) mortal(es).`, u.owner); await mw(gg, u, w); } } });
    g.on('startOfCommand', async (gg, p) => { gg.updateObjectives(); if (!sc.objectives.some(o => o.inFurnace && o.controller === p)) return; const r = roll(gg); await gg.notify(`Desperate Measures: D6 = ${r}${r >= 5 ? ' → ganas 1PC' : ''}.`, p); if (r >= 5) { gg._cpRule = false; gg.players[p].cp = (gg.players[p].cp || 0) + 1; } });
    progressive(g, { name: 'Promethium Exchangers', rounds: [2, 3, 4], round5: true, conds: [C1, C2, CM, ['controlas un objetivo dentro de la Furnace', (gg, p) => ctl(gg, p).some(o => o.inFurnace)]] });
    g.on('endOfBattle', async gg => { gg.updateObjectives(); for (const p of [0, 1]) if (ctl(gg, p).some(o => o.inFurnace)) await add(gg, p, 10, 'Costly Prize'); }); } },
  RAD_LEAK: { install(g, M, sc) {
    const SEC = ['Sector A', 'Sector B', 'Sector C', 'Sector D'], TBL = { 'Sector A': [1, 2, 3], 'Sector B': [2, 3, 4], 'Sector C': [3, 4, 5], 'Sector D': [4, 5, 99] };
    const level = (secs, round) => { let lv = 0; for (const s of secs) { const t = TBL[s], l = round >= t[2] ? 3 : round >= t[1] ? 2 : round >= t[0] ? 1 : 0; if (l > lv) lv = l; } return lv; };
    const restore = () => { for (const u of g.units) if (u._rad) { if (u._rad >= 1) addStat(u, 'Ld', -1); if (u._rad >= 2) addStat(u, 'M', 1); if (u._rad >= 3) addStat(u, 'T', 1); u._rad = 0; } };
    g.on('startOfRound', async gg => { restore(); for (const u of gg.units) { if (u.location !== 'battlefield' || !U.alive(u).length) continue; const secs = SEC.filter(s => uWithin(sc, s, u)); const lv = level(secs, gg.round); if (!lv) continue; u._rad = lv;
      addStat(u, 'Ld', 1); if (lv >= 2) addStat(u, 'M', -1); if (lv >= 3) addStat(u, 'T', -1); await gg.notify(`Rad Exposure: ${u.name} sufre radiación ${['', 'Mild', 'High', 'Extreme'][lv]} (${secs.join(', ')}) esta ronda.`, u.owner); } });
    g.on('endOfRound', async () => restore());
    progressive(g, { name: 'Urgent Takeover', rounds: [2, 3, 4], round5: true, conds: [C1, C2, CM] });
    g.on('endOfBattle', async gg => { gg.updateObjectives(); const cr = sc.objectives.filter(o => o.label === 'Critical'); for (const p of [0, 1]) if (cr.length === 2 && cr.every(o => o.controller === p)) await add(gg, p, 15, 'Salvation Shrines'); }); headKill(g, 15); } },
  VOID_THE_SHIP: { first: 'defender', install(g, M, sc) {
    sc.baBlocked = (x, y, m) => regs(sc, 'Inaccessible Area').some(r => Math.hypot(Math.max(r.x1 - x, 0, x - r.x2), Math.max(r.y1 - y, 0, y - r.y2)) < (m.r || 0) - 1e-6);
    g.baHatchError = (h, u, p) => (h.airlock ? (p !== M.attacker ? 'Un Airlock solo puede abrirlo el Atacante' : (h.open ? 'Un Airlock abierto no puede cerrarse' : null)) : null);
    g.on('endOfBattle', async gg => { const air = sc.hatchways.filter(h => h.airlock); const op = air.filter(h => h.open).length, cl = air.length - op; if (op) await add(gg, M.attacker, 20 * op, `Maintain Ship Integrity: ${op} Airlock(s) abierto(s)`); if (cl) await add(gg, 1 - M.attacker, 20 * cl, `Maintain Ship Integrity: ${cl} Airlock(s) cerrado(s)`); });
    headKill(g, 10); },
    assign(g, M, sc, att) { for (const z of sc.entryZones) if (z.role === 'patrol') { z.owner = 1 - att; z.deployOnly = true; } } },
  PULL_THEIR_TEETH: { first: 'attacker', assign(g, M, sc, att) { M.raw[att] = 60; M.vp[att] = 60; }, install(g, M, sc) {
    const node = () => sc.objectives.find(o => o.label === 'Control Node'); sc.objectives.forEach(o => { if (o.label === 'Control Node') o.secureAny = true; else o.noSecure = true; });
    g.on('startOfCommand', async (gg, p) => { gg.updateObjectives(); const att = M.attacker, n = node(); const loaders = sc.objectives.filter(o => o.label === 'Loader');
      if (p === 1 - att) { const c = loaders.filter(o => o.controller === p).length, per = n && n.controller === p ? 10 : 5; if (c) { const before = M.raw[att]; sub(gg, att, per * c); await add(gg, p, per * c, `Destroy Ground Targets: ${c} Loader(s) (Atacante pierde ${Math.min(before, per * c)} PV)`); } }
      else if (n && n.controller === p) await add(gg, p, 5, 'Seize the Guns'); }); } },
  STRONGROOMS: { first: 'attacker', install(g, M, sc) {
    g.on('endOfBattle', async gg => { gg.updateObjectives(); const att = M.attacker, n = ctl(gg, att).length; if (n) await add(gg, att, 45 * n, `They Are Ours: ${n} objetivo(s)`);
      const d = destroyedPts(gg, att); const v = tableVP(d, [[0, 0], [125, 30], [250, 60], [375, 90]]); if (v) await add(gg, 1 - att, v, `Purge the Thieves: ${d} puntos destruidos`); }); },
    async assign(g, M, sc, att) {   // Guard Duty: por cada Strongroom, el Defensor elige una unidad y la coloca íntegramente dentro
      const def = 1 - att;
      for (const nm of ['Strongroom 1', 'Strongroom 2']) { const cands = g.units.filter(u => u.owner === def && u.location === 'setup' && U.alive(u).length && !U.unitHas(u, 'AIRCRAFT')); if (!cands.length) break;
        const c = await g.ask('guardUnit', def, { units: cands, reason: `Guard Duty: unidad que defiende ${nm}` }, () => cands[0]), u = cands.includes(c) ? c : cands[0], rs = regs(sc, nm);
        const ok = await placeIn(g, def, u, m => wholeU(m, rs), rectOf(rs[0])); await g.notify(`Guard Duty: ${u.name} se coloca en ${nm}${ok ? '' : ' (no cabe íntegramente; colocación más cercana al centro)'}.`, def); } } },
  JAILBREAK: { first: 'attacker', install(g, M, sc) {
    const cells = sc.regions['Prison Cells'][0];
    M.prisonHatch = sc.hatchways.reduce((b, h) => { const d = Math.hypot((h.x1 + h.x2) / 2 - (cells.x1 + cells.x2) / 2, (h.y1 + h.y2) / 2 - cells.y2); return !b || d < b[0] ? [d, h] : b; }, null)[1]; M.prisonHatch.prison = true;
    const guardsIn = () => { const gz = sc.entryZones.filter(z => z.role === 'guard'); return g.units.some(x => x.owner === 1 - M.attacker && x.location === 'battlefield' && U.alive(x).length && gz.some(z => U.alive(x).every(m => wholeRect(z, m)))); };
    g.baHatchError = (h, u, p) => { if (!h.prison) return null; if (p === 1 - M.attacker) return 'Los Defensores no pueden operar el Hatchway de las Prison Cells'; if (h.open) return 'Una vez abierto, el Hatchway de las Prison Cells no puede cerrarse'; if (u === M.prisoner && guardsIn()) return 'La unidad encarcelada no puede operar el Hatchway con una unidad Defensora íntegramente en la Guard Entry Zone'; return null; };
    g.baHatchRoll = async (u, h, p) => { if (!h.prison || h.open || u !== M.prisoner) return true; const r = roll(g), T = toughOf(u); await g.notify(`Imprisoned: ${u.name} intenta abrir el Hatchway de las Prison Cells: D6 = ${r} (Toughness ${T}).`, p); if (r >= T) { await g.notify('El Hatchway permanece cerrado.', p); return false; } return true; };
    g.baEZAllowed = z => { if (z.owner !== 1 - M.attacker) return true; return g.battleStarted ? z.role === 'backup' : (z.role === 'guard' || z.role === 'patrol'); };
    sc.baBlocked = (x, y, m, from) => !!(from && from[0] === x && from[1] === y && m.unit !== M.prisoner && Math.hypot(Math.max(cells.x1 - x, 0, x - cells.x2), Math.max(cells.y1 - y, 0, y - cells.y2)) < (m.r || 0) - 1e-6);   // solo la unidad encarcelada puede «colocarse» en las Prison Cells
    g.on('startOfRound', async gg => {   // Silent Infiltration
      if (gg.round !== 1) return; const att = M.attacker; let mod = 0; const used = new Set();
      for (;;) { const cands = gg.units.filter(u => u.owner === att && u.location === 'battlefield' && U.alive(u).length && !used.has(u) && !gg.engaged(u)); if (!cands.length) return;
        const c = await gg.ask('silentInfiltrationUnit', att, { units: cands, optional: true }, () => null); if (!c || !cands.includes(c)) return; used.add(c);
        const r = roll(gg), res = r - mod; await gg.notify(`Silent Infiltration: ${c.name} tira D6 = ${r}${mod ? ' −' + mod : ''} = ${res}.`, att); if (res < 2) { await gg.notify('¡Salta la alarma! Termina la infiltración.', att); return; }
        c.flags.moveSet = 6; try { await gg.doMove(c, 'normal', att); } finally { delete c.flags.moveSet; } mod++; } });
    g.on('endOfBattle', async gg => { const u = M.prisoner; if (!u) return; const att = M.attacker, inCells = uWithin(sc, 'Prison Cells', u); let a = 0, d = 0;
      const eng = U.alive(u).length && gg.engagedWith(u).some(x => x.owner === 1 - att);
      if (inCells) { a = 0; d = 90; } else if (gone(u)) { a = 30; d = 60; } else if (eng) { a = 60; d = 30; } else { a = 90; d = 0; }
      if (a) await add(gg, att, a, 'Escape'); if (d) await add(gg, 1 - att, d, 'Escape'); }); },
    async assign(g, M, sc, att) {   // Imprisoned (Atacante) + Prison Guards (Defensor): unidad en la Guard Entry Zone
      const def = 1 - att, cells = sc.regions['Prison Cells'][0], cr = rectOf(cells);
      const c1 = g.units.filter(u => u.owner === att && u.location === 'setup' && U.alive(u).length && pts(u) >= 60 && !U.unitHas(u, 'AIRCRAFT') && g.ezFits(u, cr));
      if (c1.length) { const c = await g.ask('imprisonedUnit', att, { units: c1, reason: 'Imprisoned: unidad (≥60 puntos) encarcelada en las Prison Cells' }, () => c1[0]), u = c1.includes(c) ? c : c1[0];
        M.prisoner = u; await placeIn(g, att, u, m => wholeU(m, [cells]), cr); u.flags.imprisoned = true; await g.notify(`Imprisoned: ${u.name} empieza encarcelada en las Prison Cells.`, att); }
      const gz = sc.entryZones.filter(z => z.role === 'guard'); const c2 = g.units.filter(u => u.owner === def && u.location === 'setup' && U.alive(u).length && !U.unitHas(u, 'AIRCRAFT'));
      if (gz.length && c2.length) { const c = await g.ask('guardUnit', def, { units: c2, reason: 'Prison Guards: una unidad debe colocarse en la Guard Entry Zone' }, () => c2[0]), u = c2.includes(c) ? c : c2[0], z = gz[0];
        const ok = await placeIn(g, def, u, m => wholeRect(z, m), z); if (g.ezCommit) g.ezCommit(u); await g.notify(`Prison Guards: ${u.name} se coloca en la Guard Entry Zone${ok ? '' : ' (lo más cerca posible del centro)'}.`, def); } } },
  POWER_THE_GENERATORS: { first: 'defender', install(g, M, sc) {
    sc.secureAny = true; sc.levels = 2; const names = ['A', 'B', 'C', 'D', 'E'].map(l => 'Access Zone ' + l);
    const zoneOfModel = m => names.map(n => [n, regs(sc, n).findIndex(r => touchR(m, r))]).find(x => x[1] >= 0);
    const zoneRectOf = (m, s0) => { const z = zoneOfModel({ x: s0.x, y: s0.y, r: m.r }); return z ? regs(sc, z[0])[z[1]] : null; };
    sc.baCross = (m, o, probe) => { if (g.phase !== 'fight' || !m.unit) return false; const a = zoneOfModel(m); if (!a) return false;
      if (probe) { const mate = regs(sc, a[0])[1 - a[1]]; return g.units.some(e => e.owner !== m.unit.owner && e.location === 'battlefield' && U.alive(e).some(x => touchR(x, mate))); }
      if (!o.unit || m.unit.owner === o.unit.owner) return false; const b = zoneOfModel(o); return !!(b && a[0] === b[0] && a[1] !== b[1]); };
    g.baPileSpec = (u, spec) => { const w0 = spec.while; if (!w0) return;
      spec.while = saved => { const sv = new Map(saved), crossM = []; for (const m of U.alive(u)) { const s0 = saved.get(m.id); if (s0 && sc.baCross({ x: s0.x, y: s0.y, r: m.r, unit: u }, null, true)) { crossM.push([m, s0]); sv.set(m.id, { x: m.x, y: m.y }); } }
        for (const [m, s0] of crossM) { const zr = zoneRectOf(m, s0); if (!zr) continue; const c = [(zr.x1 + zr.x2) / 2, (zr.y1 + zr.y2) / 2]; if (!(Math.hypot(m.x - c[0], m.y - c[1]) < Math.hypot(s0.x - c[0], s0.y - c[1]) - 1e-9) && (m.x !== s0.x || m.y !== s0.y)) return 'Fighting Between Decks: el modelo debe terminar más cerca del centro de la Access Zone'; }
        return w0(sv); }; };
    g.on('endOfPhase', async (gg, ph, p) => { if (ph !== 'movement') return;
      const cand = () => gg.units.filter(u => u.owner === p && u.location === 'battlefield' && U.alive(u).length && !u._lvl && names.some(n => uWholly(sc, n, u)));
      for (;;) { const left = cand(); if (!left.length) break; const u = await gg.ask('changeLevelUnit', p, { units: left, optional: true }, () => null); if (!u || !left.includes(u)) break; u._lvl = true; await changeLevel(gg, sc, u, p, names); }
      for (const u of gg.units) delete u._lvl; });
    g.on('endOfPhase', async (gg, ph, p) => { if (ph === 'command' && p === M.attacker && gg.round < 5) await powerUp(gg, M, sc, p); });
    g.on('missionEndOfTurn', async (gg, p) => { if (gg.round === 5 && p === M.attacker) await powerUp(gg, M, sc, p); });
    g.on('endOfBattle', async gg => { const att = M.attacker, d = destroyedPts(gg, att); const v = tableVP(d, [[0, 0], [125, 15], [250, 40], [375, 60], [500, 80]]); if (v) await add(gg, 1 - att, v, `Rout and Crush Them: ${d} puntos destruidos`); if (warlordDead(gg, att)) await add(gg, 1 - att, 20, 'WARLORD atacante destruido'); }); } },
  CORRUPT_THE_MACHINE_SPIRIT: { first: 'defender', install(g, M, sc) {
    M.corrupted = 0; M.cons = new Set(); M.steam = null; M.grav = null; M.comms = null;
    g.baRangedError = (u, m, w, t) => { if (!M.steam) return null; const d = Math.min(...U.alive(t).map(o => require('./geom').hdist(m, o))); return d > 6 + 1e-9 ? 'Steam Venting Overrides: no se puede disparar a más de 6" del modelo atacante' : null; };
    g.baGravity = () => !!M.grav; g.baNoCP = p => !!M.comms && p === 1 - M.attacker;
    g.on('startOfPhase', async (gg, ph, p) => { if (ph !== 'command' || p !== M.attacker) return; if (M.steam && gg.turn > M.steam) M.steam = null; if (M.grav && gg.turn > M.grav) M.grav = null; });
    g.on('endOfPhase', async (gg, ph, p) => { if (ph !== 'command' || p !== M.attacker) return; if (M.comms && gg.turn > M.comms) M.comms = null;
      gg.updateObjectives(); for (const o of ctl(gg, p).slice()) { if (!(await gg.ask('corruptObjective', p, { objective: o }, () => true))) continue; const r = roll(gg); await gg.notify(`Corrupt the Machine Spirit: D6 = ${r} en ${o.name}.`, p); if (r < 2) continue;
        o.removed = true; sc.objectives.splice(sc.objectives.indexOf(o), 1); M.corrupted++;
        const opts = ['Door Controls', 'Steam Venting Overrides', 'Gravitational Systems', 'Communications Network'].filter(x => !M.cons.has(x)); if (!opts.length) continue;
        const c = opts.length > 1 ? await gg.ask('corruptConsequence', p, { options: opts }, () => opts[0]) : opts[0]; const pick = opts.includes(c) ? c : opts[0]; M.cons.add(pick); await gg.notify(`Objetivo corrompido y retirado. Consecuencia: ${pick}.`, p);
        if (pick === 'Door Controls') { for (let k = 0; k < 3; k++) { const h = await gg.ask('selectHatchway', p, { options: sc.hatchways, optional: true }, () => null); if (!h || !sc.hatchways.includes(h)) break; h.open = !h.open; } }
        if (pick === 'Steam Venting Overrides') M.steam = gg.turn;
        if (pick === 'Gravitational Systems') { M.grav = gg.turn; for (const u of gg.units) { delete u.flags.setToDefend; delete u.flags.boardingOverwatch; } }
        if (pick === 'Communications Network') M.comms = gg.turn; } });
    g.on('endOfBattle', async gg => { gg.updateObjectives(); const att = M.attacker; if (M.corrupted) await add(gg, att, 20 * M.corrupted, `Humble the Machine: ${M.corrupted} objetivo(s) corrompido(s)`); const n = ctl(gg, 1 - att).length; if (n) await add(gg, 1 - att, 30 * n, `Thwart the Corrupters: ${n} objetivo(s)`); }); } },
};

async function changeLevel(g, sc, u, p, names) {
  const ms = U.alive(u), zn = names.find(n => uWholly(sc, n, u)); if (!zn) return; const R = regs(sc, zn), fi = R.findIndex(r => ms.every(m => wholeU(m, [r]))); if (fi < 0) return;
  const from = R[fi], to = R[1 - fi], dx = to.x1 - from.x1, dy = to.y1 - from.y1, others = g.units.filter(x => x !== u && x.location === 'battlefield').flatMap(x => U.alive(x));
  const placed = [], free = (m, x, y) => !others.concat(placed).some(o => Math.hypot(o.x - x, o.y - y) < (o.r || 0) + m.r - 1e-6) && x - m.r >= to.x1 && x + m.r <= to.x2 && y - m.r >= to.y1 && y + m.r <= to.y2;
  const order = ms.slice().sort((a, b) => (b.r || 0) - (a.r || 0)), plan = [];
  for (const m of order) { const bx = m.x + dx, by = m.y + dy; let best = null; for (let rr = 0; rr <= 8 && !best; rr += 0.25) for (let k = 0; k < Math.max(1, Math.round(rr * 8)) && !best; k++) { const a = k / Math.max(1, Math.round(rr * 8)) * 2 * Math.PI, x = bx + rr * Math.cos(a), y = by + rr * Math.sin(a); if (free(m, x, y)) best = [x, y]; }
    if (!best) { await g.notify(`Change Level: ${u.name} no cabe en la Access Zone del otro nivel.`, p); return; } plan.push([m, best]); placed.push({ x: best[0], y: best[1], r: m.r }); }
  for (const [m, [x, y]] of plan) { m.x = x; m.y = y; }
  g.tf(u).hatchOpenedNoCharge = true; await g.notify(`Change Level: ${u.name} cambia de nivel por la ${zn}.`, p); await g.trigger('unitSetUp', u, p);
}
async function powerUp(g, M, sc, p) {
  g.updateObjectives(); const gens = sc.objectives.filter(o => o.kind === 'generator' && o.controller === p), terms = sc.objectives.filter(o => o.kind === 'terminal'); const powered = new Set();
  for (let i = 0; i < gens.length; i++) { const left = terms.filter(t => !powered.has(t)); if (!left.length) break; const t = left.length > 1 ? await g.ask('selectObjective', p, { options: left }, () => left[0]) : left[0]; powered.add(left.includes(t) ? t : left[0]); }
  const n = [...powered].filter(t => t.controller === p).length; if (n) await add(g, p, 10 * n, `Access the Data: ${n} Terminal(es) alimentado(s)`);
}

module.exports = { MISSIONS, MAPS, scenarioFor, install, assign, firstTurn, byD33, byD6, destroyedPts, underdog };
