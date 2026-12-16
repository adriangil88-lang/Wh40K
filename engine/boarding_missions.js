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
const inRect = (x, y, r) => x >= r.x1 && x <= r.x2 && y >= r.y1 && y <= r.y2;
const inRegion = (sc, name, m) => ((sc.regions || {})[name] || []).some(r => inRect(m.x, m.y, r));
const whollyInRegion = (sc, name, u) => U.alive(u).length > 0 && U.alive(u).every(m => inRegion(sc, name, m));
const inCompartment = (sc, name, m) => { const c = sc.compartments && sc.compartments[name]; if (!c) return false; const y = Math.round(m.y / c.res) * c.res; return c.runs.some(r => Math.abs(r[0] - y) < 1e-6 && m.x >= r[1] - c.res / 2 && m.x <= r[2] + c.res / 2); };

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
  if (M.rules.assign) M.rules.assign(g, M, sc, attacker);
  const ft = firstTurn(g, attacker); if (ft != null) { g.first = ft; g.active = ft; }
  if (!M.underdogDone) await underdog(g, M);
}
function firstTurn(g, attacker) { const M = g.mission; return M && M.rules.first ? (M.rules.first === 'attacker' ? attacker : 1 - attacker) : null; }
const roll = g => g.dice.d6();
const mw = async (g, u, n) => { await require('./attack').mortalWoundsA(g.ctx(), u, n); await g.flushDestroyed(); };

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
    g.lightsOffFor = (m) => { for (const a of Object.keys(M.lightsOff)) if (M.lightsOff[a] && inRegion(sc, a, m)) return a; return null; };
    g.on('endOfPhase', async (gg, ph, p) => { if (ph !== 'movement') return; for (const a of Object.keys(M.lightsOff)) { const r = roll(gg); M.lightsOff[a] = r <= 3; await gg.notify(`Lights Out (${a}): D6 = ${r} → ${r <= 3 ? 'se apagan las luces hasta el final del turno' : 'luces encendidas'}.`, p); } });
    g.on('endOfTurn', async () => { for (const a of Object.keys(M.lightsOff)) M.lightsOff[a] = false; });
    progressive(g, { name: 'Lock It Down!', rounds: [2, 3, 4], round5: true, conds: [C1, C2, CM] });
    g.on('endOfBattle', async gg => { gg.updateObjectives(); for (const p of [0, 1]) for (const a of ['Lighting Area 1', 'Lighting Area 2']) { const os = sc.objectives.filter(o => (sc.regions[a] || []).some(r => inRect(o.x, o.y, r))); if (os.length && os.every(o => o.controller === p)) await add(gg, p, 15, `Seek Sanctuary: ${a}`); } }); } },
  HULL_BREACH: { install(g, M, sc) {
    M.vented = null; M.downloaded = new Set();
    g.on('startOfRound', async gg => { M.vented = null; if (gg.round < 2) return; const att = M.attacker ?? 0, r = roll(gg); await gg.notify(`Deadly Decompression: el Atacante tira D6 = ${r}.`, att); if (r < 3) return;
      const d = roll(gg), name = 'Compartment ' + d; M.vented = name; await gg.notify(`Deadly Decompression: el Defensor tira D6 = ${d}: ${name} queda expuesto al vacío hasta el final de la ronda.`, 1 - att);
      for (const h of sc.hatchways) if (h.open && inCompartment(sc, name, { x: (h.x1 + h.x2) / 2, y: (h.y1 + h.y2) / 2 })) h.open = false;
      for (const u of gg.units) if (u.location === 'battlefield' && U.alive(u).length && whollyInC(sc, name, u)) { const w = Math.floor((roll(gg) - 1) / 2) + 1; await mw(gg, u, w); } });
    g.on('endOfRound', async () => { M.vented = null; });
    g.baVentedModel = m => !!(M.vented && inCompartment(sc, M.vented, m));
    g.baMissionManoeuvres = (u, p) => { const o = g.objectivesInRange(u).filter(x => x.controller === p && !M.downloaded.has(x.id) && !(M.pend || []).some(q => q.obj === x)); return (M.dlUsed || {})[g.turn] ? [] : o.length ? ['Download Data'] : []; };
    g.baManoeuvreSet = async (u, p, mode) => { if (mode !== 'Download Data') return; const o = g.objectivesInRange(u).filter(x => x.controller === p && !M.downloaded.has(x.id)); const t = o.length > 1 ? await g.ask('selectObjective', p, { options: o }, () => o[0]) : o[0]; (M.pend ||= []).push({ p, unit: u, obj: t, turn: g.turn }); (M.dlUsed ||= {})[g.turn] = true; };
    g.on('startOfCommand', async (gg, p) => { for (const q of (M.pend || []).filter(x => x.p === p)) { M.pend.splice(M.pend.indexOf(q), 1); if (!q.unit.flags.battleShocked && U.alive(q.unit).length && gg.objectivesInRange(q.unit).includes(q.obj)) { M.downloaded.add(q.obj.id); await add(gg, p, 15, `Data Retrieval: datos descargados de ${q.obj.name}`); } } });
    progressive(g, { name: 'Temporary Stabilisation', rounds: [2, 3, 4], round5: true, conds: [C1, C2, CM] }); } },
  CONTROL_CENTRE: { install(g, M, sc) {
    progressive(g, { name: 'Secure at All Costs', rounds: [2, 3, 4], round5: true, conds: [C1, C2, CM, ['controlas el objetivo A', labelled('A', 1)]] }); headKill(g, 10);
    g.on('startOfCommand', async (gg, p) => { gg.updateObjectives(); const B = sc.objectives.find(o => o.label === 'B'); if (!B || B.controller !== p) return; const us = gg.units.filter(u => u.owner === p && u.location === 'battlefield' && U.alive(u).length && !u.flags.battleShocked && gg.objectivesInRange(u).includes(B)); if (!us.some(u => !gg.engaged(u))) return;
      if (!(await gg.ask('unlockOverrides', p, { objective: B }, () => true))) return; for (const h of sc.hatchways) h.open = true; await gg.notify('Unlock Overrides: se abren todos los Hatchways del campo.', p); }); } },
  THE_FURNACE: { install(g, M, sc) {
    const inF = m => inRegion(sc, 'Furnace', m); sc.objectives.forEach(o => { o.inFurnace = inF(o); if (o.inFurnace) o.secureAny = true; });
    g.baMissionManoeuvres = (u, p) => { if (!(M.burn ||= {})[g.turn + ':' + p] && sc.entryZones.some(z => z.role === 'furnaceControl' && U.alive(u).some(m => m.x >= z.x && m.x <= z.x + z.w && m.y >= z.y && m.y <= z.y + z.h))) return ['Turn on the Burners']; return []; };
    g.baManoeuvreSet = async (u, p, mode) => { if (mode === 'Turn on the Burners') { (M.burn ||= {})[g.turn + ':' + p] = true; M.burning = g.turn; } };
    g.on('endOfTurn', async (gg, p) => { if (M.burning !== gg.turn) return; M.burning = null;
      for (const u of gg.units) { if (u.location !== 'battlefield' || !U.alive(u).length || !U.alive(u).every(inF)) continue; let w = 0; for (const m of U.alive(u)) if (roll(gg) >= 4) w++; w = Math.min(3, w); if (w) { await gg.notify(`Turn on the Burners: ${u.name} sufre ${w} herida(s) mortal(es).`, u.owner); await mw(gg, u, w); } } });
    g.on('startOfCommand', async (gg, p) => { gg.updateObjectives(); if (!sc.objectives.some(o => o.inFurnace && o.controller === p)) return; const r = roll(gg); if (r >= 5) { gg.players[p].cp = (gg.players[p].cp || 0) + 1; await gg.notify(`Desperate Measures: D6 = ${r} → ganas 1PC.`, p); } });
    progressive(g, { name: 'Promethium Exchangers', rounds: [2, 3, 4], round5: true, conds: [C1, C2, CM, ['controlas un objetivo dentro de la Furnace', (gg, p) => ctl(gg, p).some(o => o.inFurnace)]] });
    g.on('endOfBattle', async gg => { gg.updateObjectives(); for (const p of [0, 1]) if (ctl(gg, p).some(o => o.inFurnace)) await add(gg, p, 10, 'Costly Prize'); }); } },
  RAD_LEAK: { install(g, M, sc) {
    const SEC = ['Sector A', 'Sector B', 'Sector C', 'Sector D'], TBL = { 'Sector A': [1, 2, 3], 'Sector B': [2, 3, 4], 'Sector C': [3, 4, 5], 'Sector D': [4, 5, 99] };   // rondas en que empieza Mild / High / Extreme
    const level = (secs, round) => { let lv = 0; for (const s of secs) { const t = TBL[s]; const l = round >= t[2] ? 3 : round >= t[1] ? 2 : round >= t[0] ? 1 : 0; if (l > lv) lv = l; } return lv; };
    g.radLevelOf = u => u._rad || 0;
    g.on('startOfRound', async gg => { for (const u of gg.units) { u._rad = 0; if (u.location !== 'battlefield' || !U.alive(u).length) continue; const secs = SEC.filter(s => U.alive(u).some(m => inRegion(sc, s, m))); u._rad = level(secs, gg.round);
      if (u._rad) await gg.notify(`Rad Exposure: ${u.name} sufre radiación ${['', 'Mild', 'High', 'Extreme'][u._rad]} esta ronda.`, u.owner); } });
    progressive(g, { name: 'Urgent Takeover', rounds: [2, 3, 4], round5: true, conds: [C1, C2, CM] });
    g.on('endOfBattle', async gg => { gg.updateObjectives(); const cr = sc.objectives.filter(o => o.label === 'Critical'); for (const p of [0, 1]) if (cr.length === 2 && cr.every(o => o.controller === p)) await add(gg, p, 15, 'Salvation Shrines'); }); headKill(g, 15); } },
  VOID_THE_SHIP: { first: 'defender', install(g, M, sc) {
    g.baAirlockError = (h, p) => h.airlock ? (p !== M.attacker ? 'Un Airlock solo puede abrirlo el Atacante' : (h.open ? 'Un Airlock abierto no puede cerrarse' : null)) : null;
    g.baInaccessible = m => inRegion(sc, 'Inaccessible Area', m);
    g.on('endOfBattle', async gg => { const air = sc.hatchways.filter(h => h.airlock); const op = air.filter(h => h.open).length, cl = air.length - op; if (op) await add(gg, M.attacker, 20 * op, `Maintain Ship Integrity: ${op} Airlock(s) abierto(s)`); if (cl) await add(gg, 1 - M.attacker, 20 * cl, `Maintain Ship Integrity: ${cl} Airlock(s) cerrado(s)`); });
    headKill(g, 10); },
    assign(g, M, sc, att) { for (const z of sc.entryZones) if (z.role === 'patrol') { z.owner = 1 - att; z.deployOnly = true; } } },
  PULL_THEIR_TEETH: { first: 'attacker', assign(g, M, sc, att) { M.raw[att] = 60; M.vp[att] = 60; }, install(g, M, sc) {
    const node = () => sc.objectives.find(o => o.label === 'Control Node'); sc.objectives.forEach(o => { if (o.label === 'Control Node') o.secureAny = true; else o.noSecure = true; });
    g.on('startOfCommand', async (gg, p) => { gg.updateObjectives(); const att = M.attacker, n = node(); const loaders = sc.objectives.filter(o => o.label === 'Loader');
      if (p === 1 - att) { const c = loaders.filter(o => o.controller === p).length, per = n && n.controller === p ? 10 : 5; if (c) { sub(gg, att, per * c); await add(gg, p, per * c, `Destroy Ground Targets: ${c} Loader(s)`); } }
      else if (n && n.controller === p) await add(gg, p, 5, 'Seize the Guns'); }); } },
  STRONGROOMS: { first: 'attacker', install(g, M, sc) {
    g.on('endOfBattle', async gg => { gg.updateObjectives(); const att = M.attacker, n = ctl(gg, att).length; if (n) await add(gg, att, 45 * n, `They Are Ours: ${n} objetivo(s)`);
      const d = destroyedPts(gg, att); const v = tableVP(d, [[0, 0], [125, 30], [250, 60], [375, 90]]); if (v) await add(gg, 1 - att, v, `Purge the Thieves: ${d} puntos destruidos`); }); },
    assign(g, M, sc, att) { M.guardDuty = true; } },
  JAILBREAK: { first: 'attacker', install(g, M, sc) {
    const cells = sc.regions['Prison Cells'][0], inCells = m => inRect(m.x, m.y, cells);
    M.prisonHatch = sc.hatchways.reduce((b, h) => { const d = Math.hypot((h.x1 + h.x2) / 2 - (cells.x1 + cells.x2) / 2, (h.y1 + h.y2) / 2 - cells.y2); return !b || d < b[0] ? [d, h] : b; }, null)[1]; M.prisonHatch.prison = true;
    g.baPrisonHatchError = (h, u, p) => { if (!h.prison) return null; if (p === 1 - M.attacker) return 'Los Defensores no pueden operar el Hatchway de las Prison Cells'; if (h.open) return 'Una vez abierto, el Hatchway de las Prison Cells no puede cerrarse'; return null; };
    g.baPrisonRoll = (u) => { const guards = sc.entryZones.filter(z => z.role === 'guard'); const occ = g.units.some(x => x.owner === 1 - M.attacker && x.location === 'battlefield' && U.alive(x).length && guards.some(z => U.alive(x).every(m => m.x >= z.x && m.x <= z.x + z.w && m.y >= z.y && m.y <= z.y + z.h))); return occ ? 'no' : 'roll'; };
    g.on('endOfBattle', async gg => { const u = M.prisoner; if (!u) return; const att = M.attacker; const within = U.alive(u).length && U.alive(u).every(inCells);
      let a = 0, d = 0; const eng = U.alive(u).length && g.engagedWith(u).some(x => x.owner === 1 - att);
      if (within) { a = 0; d = 90; } else if (gone(u)) { a = 30; d = 60; } else if (eng) { a = 60; d = 30; } else { a = 90; d = 0; }
      if (a) await add(gg, att, a, 'Escape'); if (d) await add(gg, 1 - att, d, 'Escape'); }); },
    assign(g, M, sc, att) { M.jail = true; } },
  POWER_THE_GENERATORS: { first: 'defender', install(g, M, sc) {
    sc.secureAny = true; M.powered = new Set();
    g.baLevelOf = m => (m.y > BH + 2 ? 1 : 0);
    const acc = () => sc.regions;
    g.on('endOfPhase', async (gg, ph, p) => { if (ph !== 'movement') return; const names = ['A', 'B', 'C', 'D', 'E'].map(l => 'Access Zone ' + l);
      const cand = gg.units.filter(u => u.owner === p && u.location === 'battlefield' && U.alive(u).length && !gg.engaged(u) || (u.owner === p && u.location === 'battlefield' && U.alive(u).length)).filter(u => names.some(n => U.alive(u).every(m => (sc.regions[n] || []).some(r => inRect(m.x, m.y, r)))));
      for (;;) { const left = cand.filter(u => !u._lvl || u._lvl !== gg.turn); if (!left.length) break; const u = await gg.ask('changeLevelUnit', p, { units: left, optional: true }, () => null); if (!u || !left.includes(u)) break; u._lvl = gg.turn; await changeLevel(gg, sc, u, p, names); } });
    g.on('endOfPhase', async (gg, ph, p) => { if (ph !== 'command' || p !== M.attacker) return; await powerUp(gg, M, sc, p); });
    g.on('missionEndOfTurn', async (gg, p) => { if (gg.round === 5 && p === M.attacker) await powerUp(gg, M, sc, p, true); });
    g.on('endOfBattle', async gg => { const att = M.attacker, d = destroyedPts(gg, att); const v = tableVP(d, [[0, 0], [125, 15], [250, 40], [375, 60], [500, 80]]); if (v) await add(gg, 1 - att, v, `Rout and Crush Them: ${d} puntos destruidos`); if (warlordDead(gg, att)) await add(gg, 1 - att, 20, 'WARLORD atacante destruido'); }); } },
  CORRUPT_THE_MACHINE_SPIRIT: { first: 'defender', install(g, M, sc) {
    M.corrupted = 0; M.cons = new Set(); M.noCPUntil = -1;
    g.on('endOfPhase', async (gg, ph, p) => { if (ph !== 'command' || p !== M.attacker) return; gg.updateObjectives(); const mine = ctl(gg, p).slice();
      for (const o of mine) { if (!(await gg.ask('corruptObjective', p, { objective: o }, () => true))) continue; const r = roll(gg); await gg.notify(`Corrupt the Machine Spirit: D6 = ${r} en ${o.name}.`, p); if (r < 2) continue;
        o.removed = true; sc.objectives.splice(sc.objectives.indexOf(o), 1); M.corrupted++;
        const opts = ['Door Controls', 'Steam Venting Overrides', 'Gravitational Systems', 'Communications Network'].filter(x => !M.cons.has(x)); if (!opts.length) continue;
        const c = opts.length > 1 ? await gg.ask('corruptConsequence', p, { options: opts }, () => opts[0]) : opts[0]; const pick = opts.includes(c) ? c : opts[0]; M.cons.add(pick); await gg.notify(`Consecuencia elegida: ${pick}.`, p);
        if (pick === 'Door Controls') { for (let k = 0; k < 3; k++) { const hs = sc.hatchways; const h = await gg.ask('selectHatchway', p, { options: hs, optional: true }, () => null); if (!h || !hs.includes(h)) break; h.open = !h.open; } }
        if (pick === 'Steam Venting Overrides') M.steamUntil = gg.turn + 1;
        if (pick === 'Gravitational Systems') { M.gravUntil = gg.turn + 1; for (const u of gg.units) { delete u.flags.setToDefend; delete u.flags.boardingOverwatch; } }
        if (pick === 'Communications Network') M.noCPUntil = gg.turn + 1; } });
    g.baSteamLimit = () => (M.steamUntil != null && g.turn <= M.steamUntil ? 6 : null); g.baGravity = () => M.gravUntil != null && g.turn <= M.gravUntil; g.baNoCP = p => p === 1 - M.attacker && M.noCPUntil >= g.turn;
    g.on('endOfBattle', async gg => { gg.updateObjectives(); const att = M.attacker; if (M.corrupted) await add(gg, att, 20 * M.corrupted, `Humble the Machine: ${M.corrupted} objetivo(s) corrompido(s)`); const n = ctl(gg, 1 - att).length; if (n) await add(gg, 1 - att, 30 * n, `Thwart the Corrupters: ${n} objetivo(s)`); }); } },
};
const whollyInC = (sc, name, u) => U.alive(u).length > 0 && U.alive(u).every(m => inCompartment(sc, name, m));

async function changeLevel(g, sc, u, p, names) {
  const zn = names.find(n => U.alive(u).every(m => (sc.regions[n] || []).some(r => inRect(m.x, m.y, r)))); if (!zn) return;
  const R = sc.regions[zn], from = R.find(r => inRect(U.alive(u)[0].x, U.alive(u)[0].y, r)), to = R.find(r => r !== from); if (!from || !to) return;
  const dx = to.x1 - from.x1, dy = to.y1 - from.y1; for (const m of U.alive(u)) { m.x += dx; m.y += dy; } await g.notify(`Change Level: ${u.name} cambia de nivel por la ${zn}.`, p);
  await g.trigger('unitSetUp', u, p);
}
async function powerUp(g, M, sc, p, end) {
  g.updateObjectives(); const gens = sc.objectives.filter(o => o.kind === 'generator' && o.controller === p), terms = sc.objectives.filter(o => o.kind === 'terminal'); const powered = new Set();
  for (let i = 0; i < gens.length; i++) { const left = terms.filter(t => !powered.has(t)); if (!left.length) break; const t = left.length > 1 ? await g.ask('selectObjective', p, { options: left }, () => left[0]) : left[0]; powered.add(t && left.includes(t) ? t : left[0]); }
  const n = [...powered].filter(t => t.controller === p).length; if (n) await add(g, p, 10 * n, `Access the Data: ${n} Terminal(es) alimentado(s)`);
}

module.exports = { MISSIONS, MAPS, scenarioFor, install, assign, firstTurn, byD33, byD6, inRegion, inCompartment, destroyedPts, underdog };
