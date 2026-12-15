'use strict';
// Misiones: puntuación de cartas primarias/secundarias (missions_exact.json, transcritas a mano de las cartas).
// Escenario: objectives:[{id,x,y,role:'home0'|'home1'|'central'|'expansion'|'other', controller}]
// Condiciones soportadas hoy: las que dependen solo de objetivos y de unidades destruidas. El resto se anuncia como "manual".
// (sin fs/path: las cartas se incluyen con require JSON)
const CARDS = require('../missions/missions_exact.json');
const isHome = (o, p) => o.role === 'home' + p;
const anyHome = o => o.role === 'home0' || o.role === 'home1';
function timing(section) { // -> {rounds:[a,b], }
  const s = section.toUpperCase();
  if (/FIRST & SECOND/.test(s)) return r => r <= 2;
  if (/SECOND & THIRD/.test(s)) return r => r === 2 || r === 3;
  if (/SECOND TO FOURTH/.test(s)) return r => r >= 2 && r <= 4;
  if (/FOURTH BATTLE ROUND ONWARDS/.test(s)) return r => r >= 4;
  if (/SECOND BATTLE ROUND ONWARDS/.test(s)) return r => r >= 2;
  if (/FIFTH BATTLE ROUND/.test(s)) return r => r === 5;
  if (/FIRST BATTLE ROUND/.test(s)) return r => r === 1;
  return () => true;
}
function whenSlot(when) { // cuándo se puntúa
  const w = when.toLowerCase();
  if (/command phase/.test(w)) return 'command';
  if (/opponent's turn/.test(w)) return 'oppTurn';
  if (/either player/.test(w) || /end of a turn/.test(w)) return 'anyTurn';
  if (/end of your turn/.test(w)) return 'turn';
  return null;
}
// ---- Predicados de objetivos -> nº de veces que se cumple (0 = no) o null = no soportado
function counts(g, p) {
  const obs = g.scenario.objectives || [], opp = 1 - p;
  const mine = obs.filter(o => o.controller === p), theirs = obs.filter(o => o.controller === opp);
  return { obs, mine, theirs, mineEx: mine.filter(o => !isHome(o, p)), mineExAny: mine.filter(o => !anyHome(o)) };
}
function evalItem(g, p, text, snap) {
  const t = text.replace(/\s+/g, ' ').trim(); const C = counts(g, p); const opp = 1 - p;
  let m;
  if (t === 'You control one or more central objectives.') return C.mine.some(o => o.role === 'central') ? 1 : 0;
  if (t === 'You control one or more objectives (excluding your home objective).') return C.mineEx.length ? 1 : 0;
  if (t === 'You control one or more objectives (excluding home objectives).') return C.mineExAny.length ? 1 : 0;
  if (t === 'For each objective you control (excluding your home objective).') return C.mineEx.length;
  if (t === 'For each objective you control.') return C.mine.length;
  if (t === 'You control more objectives than your opponent.') return C.mine.length > C.theirs.length ? 1 : 0;
  if (t === 'You control more objectives than your opponent.') return 0;
  if (t === "You control your opponent's home objective.") return C.obs.some(o => isHome(o, opp) && o.controller === p) ? 1 : 0;
  if (t === 'You control three or more objectives.') return C.mine.length >= 3 ? 1 : 0;
  if (t === 'You control two or more objectives.') return C.mine.length >= 2 ? 1 : 0;
  if (t === 'You control four or more objectives.') return C.mine.length >= 4 ? 1 : 0;
  if (t === 'You control one or more objectives you did not control at the start of the turn (excluding your home objective).') return C.mineEx.some(o => !snap.has(o.id)) ? 1 : 0;
  if (t === 'For each objective you control that you did not control at the start of the turn (excluding your home objective).') return C.mineEx.filter(o => !snap.has(o.id)).length;
  if (t === 'You control one or more central objectives and one or more expansion objectives.') return C.mine.some(o => o.role === 'central') && C.mine.some(o => o.role === 'expansion') ? 1 : 0;
  if (t === 'You control one or more objectives (excluding home objectives).') return C.mineExAny.length ? 1 : 0;
  if (t === "You control your opponent's home objective and/or each expansion objective.") { const ex = C.obs.filter(o => o.role === 'expansion'); return (C.obs.some(o => isHome(o, opp) && o.controller === p) || (ex.length && ex.every(o => o.controller === p))) ? 1 : 0; }
  if (t === 'You control two or more objectives within No Man\'s Land (excluding your home objective).') return null;
  if (t === 'One or more enemy units were destroyed this turn.') return g.mission.destroyedThisTurn.some(d => d.owner === opp) ? 1 : 0;
  if (t === 'For each enemy unit destroyed this turn.') return g.mission.destroyedThisTurn.filter(d => d.owner === opp).length;
  if (t === 'For each enemy unit destroyed this turn.') return 0;
  if (t === 'More enemy units were destroyed this turn than friendly units were destroyed in the previous turn.') return g.mission.destroyedThisTurn.filter(d => d.owner === opp).length > g.mission.destroyedPrevTurn.filter(d => d.owner === p).length ? 1 : 0;
  if (t === 'For each of those objectives (excluding your home objective) if you control your home objective.') return C.obs.some(o => isHome(o, p) && o.controller === p) ? C.mineEx.length : 0; // Battlefield Dominance +2
  if (t === 'One or more of those objectives is a central objective.') return C.mineEx.some(o => o.role === 'central') ? 1 : 0; // Vital Link +4 (solo si se cumplió la línea previa)
  // ---- zonas y territorios (layouts.js) ----
  if (g.unitWithin) {
    const own = (u2, who) => u2.owner === who && u2.location === 'battlefield';
    const ok = u2 => !U.unitHas(u2, 'AIRCRAFT') && !u2.battleShocked;
    const mine = g.units.filter(u2 => own(u2, p)), theirs = g.units.filter(u2 => own(u2, opp)), mm = u2 => U.alive(u2);
    const Z = who => g.areaPred('zone', who), TT = who => g.areaPred('terr', who);
    if (t === 'No enemy units are wholly within your territory.') return theirs.some(u2 => g.unitWhollyWithin(mm(u2), TT(p))) ? 0 : 1;
    if (t === 'No enemy units are within your deployment zone.') return theirs.some(u2 => g.unitWithin(mm(u2), Z(p))) ? 0 : 1;
    if (t === "One unit from your army (excluding AIRCRAFT and Battle-shocked units) is wholly within your opponent's deployment zone.") return mine.filter(ok).filter(u2 => g.unitWhollyWithin(mm(u2), Z(opp))).length >= 1 ? 1 : 0;
    if (t === "Two or more units from your army (excluding AIRCRAFT and Battle-shocked units) are wholly within your opponent's deployment zone.") return mine.filter(ok).filter(u2 => g.unitWhollyWithin(mm(u2), Z(opp))).length >= 2 ? 1 : 0;
    if (t === "For each friendly unit (excluding AIRCRAFT and battle-shocked units) wholly within your opponent's deployment zone.") return mine.filter(ok).filter(u2 => g.unitWhollyWithin(mm(u2), Z(opp))).length;
    if (t === 'One or more friendly units (excluding AIRCRAFT and battle-shocked units) are within 6" of one or more battlefield edges and not within your territory.') return mine.filter(ok).some(u2 => ['left', 'right', 'top', 'bottom'].some(e => g.edgeDist(mm(u2), e) <= 6) && !g.unitWithin(mm(u2), TT(p))) ? 1 : 0;
    if (/^Two or more friendly units \(excluding AIRCRAFT and battle-shocked units\) are within 6" of opposite battlefield edges and one or more of those units is not within (5VP )?your territory\.$/.test(t)) {
      const near = e => mine.filter(ok).filter(u2 => g.edgeDist(mm(u2), e) <= 6);
      for (const [a, b] of [['left', 'right'], ['top', 'bottom']]) for (const u1 of near(a)) for (const u2 of near(b)) if (u1 !== u2 && (!g.unitWithin(mm(u1), TT(p)) || !g.unitWithin(mm(u2), TT(p)))) return 1;
      return 0;
    }
  }
  // ---- mecánicas propias de cartas ----
  { const M = g.mission, sc = g.scenario, G = require('./geom'), TT2 = require('./terrain');
    const markersOf = who => M.markers.filter(k => k.owner === who);
    const aliveOn = u2 => u2.location === 'battlefield' && U.alive(u2).length > 0;
    const objHasMarker = o => M.markers.some(k => k.objId === o.id);
    if (t === 'One or more enemy units were surveilled this turn (see reverse), unless each of those units is within range of one or more objectives that have one or more operation markers within range of them.') {
      const S = (M.surveilled || []).filter(x => x.p === p && x.turn === g.turn).map(x => x.unit); if (!S.length) return 0;
      const covered = u2 => (sc.objectives || []).some(o => objHasMarker(o) && U.alive(u2).some(m => TT2.inRange(m, o, sc)));
      return S.every(covered) ? 0 : 1;
    }
    if (t === "None of your opponent's operation markers are on the battlefield.") return markersOf(opp).length ? 0 : 1;
    // ---- condiciones dependientes de la carta ("those objectives/units") ----
    const prim = M.primary, G2 = require('./geom'), enemyTerr = o => g.inTerritory && g.inTerritory(o, opp);
    if (t === 'For each of those objectives that is within your opponent\'s territory.') {
      if (prim === 'DETERMINED ACQUISITION') return C.mine.filter(enemyTerr).length;
      if (prim === 'SMOKE AND MIRRORS') return (sc.objectives || []).filter(o => o.states && o.states.decoyed === p).filter(enemyTerr).length;
    }
    if (t === 'For each of those units that is within range of one or more objectives in your opponent\'s territory.')
      return (M.turnFlags || []).filter(x => x.p === p && x.turn === g.turn && x.flag === 'sabotage' && x.unit && aliveOn(x.unit)).filter(x => (sc.objectives || []).some(o => enemyTerr(o) && U.alive(x.unit).some(m => TT2.inRange(m, o, sc)))).length;
    if (t === 'For each of your operation markers within range of one of those objectives (see reverse).') {
      const ids = new Set(C.mine.filter(o => o.role === 'central').map(o => o.id)); return markersOf(p).filter(k => ids.has(k.objId)).length;
    }
    const destroyedEnemy = () => (M.destroyedThisTurn || []).filter(d => d.owner === opp && d.unit);
    if (t === 'One or more enemy units were destroyed this turn by a friendly unit that was within range of one or more objectives.') return destroyedEnemy().some(d => d.killer && d.killer.owner === p && d.killerInRange) ? 1 : 0;
    if (t === 'One or more enemy units that started the turn within range of one or more objectives were destroyed this turn.') return destroyedEnemy().some(d => (M.startInRange || new Set()).has(d.unit)) ? 1 : 0;
    if (t === 'One or more enemy units that started the turn within range of one or more central objectives are destroyed.') return destroyedEnemy().some(d => (M.startInRangeCentral || new Set()).has(d.unit)) ? 1 : 0;
    if (t === 'One or more enemy units that started the turn within a terrain area are destroyed.') return destroyedEnemy().some(d => ((M.startAreas || new Map()).get(d.unit) || []).length) ? 1 : 0;
    if (t === 'One or more enemy units that started the turn within a terrain area were destroyed, if that terrain area is trapped.') return destroyedEnemy().some(d => ((M.startAreas || new Map()).get(d.unit) || []).some(id => (sc.areas || []).some(a => a.id === id && a.states && a.states.trapped === p))) ? 1 : 0;
    if (t === 'Only one of your opponent\'s operation markers is on the battlefield, if one or more of your units are within the same terrain area as that operation marker, and no enemy units are within that terrain area.') {
      const mk2 = markersOf(opp); if (mk2.length !== 1 || mk2[0].areaId == null) return 0; const area = (sc.areas || []).find(a => a.id === mk2[0].areaId); if (!area) return 0;
      const inA = who => g.units.some(u2 => u2.owner === who && aliveOn(u2) && U.alive(u2).some(m => TT2.inArea(m, area)));
      return inA(p) && !inA(opp) ? 1 : 0;
    }
    if (/^(Three|Four) or more friendly units are wholly within (three|four) different table quarters and not within 6" of the centre of the battlefield\.$/.test(t)) {
      const need = t.startsWith('Three') ? 3 : 4, cx = (sc.board.w) / 2, cy = (sc.board.h) / 2, quarters = new Set();
      for (const u2 of g.units.filter(x => x.owner === p && aliveOn(x))) {
        const ms = U.alive(u2); if (ms.some(m => G2.hdist(m, { x: cx, y: cy, r: 0 }) <= 6)) continue;
        const q = new Set(ms.flatMap(m => [[m.x, m.y], ...[0, 1, 2, 3, 4, 5, 6, 7].map(i => [m.x + m.r * Math.cos(i * Math.PI / 4), m.y + m.r * Math.sin(i * Math.PI / 4)])]).map(([x, y]) => (x < cx ? 0 : 1) + (y < cy ? 0 : 2)));
        if (q.size === 1) quarters.add([...q][0]);
      }
      return quarters.size >= need ? 1 : 0;
    }
    const cons = who => (sc.objectives || []).filter(o => o.states && o.states.consecrated === who);
    if (t === 'One or two objectives are consecrated.') return [1, 2].includes(cons(p).length) ? 1 : 0;
    if (t === 'Three or more objectives are consecrated.') return cons(p).length >= 3 ? 1 : 0;
    if (t === "Your opponent's home objective is consecrated.") return (sc.objectives || []).some(o => isHome(o, opp) && o.states && o.states.consecrated === p) ? 1 : 0;
    if (t === 'One or more condemned enemy units left the battlefield this turn.') return ((M.condemned && M.condemned[p]) || []).some(u2 => (M.condSnap || new Set()).has(u2) && !aliveOn(u2)) ? 1 : 0;
    if (t === 'One or more enemy units that started the turn within range of one or more objectives are destroyed.') return (M.destroyedThisTurn || []).some(d => d.owner === opp && d.unit && (M.startInRange || new Set()).has(d.unit)) ? 1 : 0;
    if (t === 'Only one of your operation markers is on the battlefield, if one or more of your units are within the same terrain area as that marker, and no enemy units are within that terrain area.') {
      const mk2 = markersOf(p); if (mk2.length !== 1 || mk2[0].areaId == null) return 0; const area = (sc.areas || []).find(a => a.id === mk2[0].areaId); if (!area) return 0;
      const inA = who => g.units.some(u2 => u2.owner === who && aliveOn(u2) && U.alive(u2).some(m => TT2.inArea(m, area)));
      return inA(p) && !inA(opp) ? 1 : 0;
    }
  }
  const flags = f => (g.mission.turnFlags || []).filter(x => x.p === p && x.turn === g.turn && x.flag === f).length;
  const stated = (list, st) => list.filter(o => o.states && o.states[st] === p);
  const mk = g.mission.markers.filter(k => k.owner === p);
  if (t === 'A friendly unit secured the asset this turn (see reverse).') return flags('securedAsset') ? 1 : 0;
  if (t === 'For each friendly unit that committed sabotage this turn (see reverse).') return flags('sabotage');
  if (t === 'A friendly unit performed a vanguard operation this turn.') return flags('vanguardOp') ? 1 : 0;
  if (t === 'A friendly unit performed a sensor sweep this turn.') return flags('sensorSweep') ? 1 : 0;
  if (t === 'For each friendly unit that completed the Extract Intelligence action this turn.') return flags('action:EXTRACT INTELLIGENCE');
  if (t === 'Three or more of your operation markers are on the battlefield.') return mk.length >= 3 ? 1 : 0;
  if (t === "One of your operation markers is within range of your opponent's home objective.") return mk.some(k => { const o = C.obs.find(x => x.id === k.objId); return o && isHome(o, opp); }) ? 1 : 0;
  if (t === 'For each objective that is decoyed (see reverse).') return stated(C.obs, 'decoyed').length;
  if (t === 'Four or more objectives are decoyed.') return stated(C.obs, 'decoyed').length >= 4 ? 1 : 0;
  if (t === 'One objective is triangulated (see reverse).') return stated(C.obs, 'triangulated').length === 1 ? 1 : 0;
  if (t === 'Two objectives are triangulated.') return stated(C.obs, 'triangulated').length === 2 ? 1 : 0;
  if (t === 'Three or more objectives are triangulated.') return stated(C.obs, 'triangulated').length >= 3 ? 1 : 0;
  if (t === 'For each terrain area trapped this turn.') return (g.scenario.areas || []).filter(a => a.states && a.states.trapped === p && a.stateTurn && a.stateTurn.trapped === g.turn).length;
  if (t === 'For each of those terrain areas that is an objective.') return (g.scenario.areas || []).filter(a => a.states && a.states.trapped === p && a.stateTurn && a.stateTurn.trapped === g.turn && C.obs.some(o => o.areaId === a.id)).length;
  return null; // condición aún sin motor: se anuncia
}

// ---------- Acciones de objetivo (16 Acciones + cartas) ----------
const T = require('./terrain'), U = require('./unit');
// spec: target 'objective'|'area'; exclHome; central; once (límite 1 por turno) o distinct (cada unidad en un objetivo distinto); completes 'endOfTurn'|'immediate'
const ACTIONS = {
  'GATHER INTEL': { name: 'EXTRACT INTELLIGENCE', phase: 'shooting', minRound: 2, target: 'objective', exclHome: true, noOwnMarker: true, distinct: true, completes: 'endOfTurnControl', effect: 'marker' },
  'VITAL LINK': { name: 'MAINTAIN CONTROL', phase: 'shooting', target: 'objective', central: true, once: true, completes: 'endOfTurnControl', effect: 'marker' },
  'SMOKE AND MIRRORS': { name: 'DECOY', phase: 'shooting', target: 'objective', exclHome: true, notState: 'decoyed', distinct: true, completes: 'endOfTurnControl', effect: 'state:decoyed' },
  'TRIANGULATION': { name: 'TRIANGULATE', phase: 'shooting', minRound: 2, target: 'objective', exclHome: true, once: true, completes: 'endOfTurnControl', effect: 'state:triangulated' },
  'SECURE ASSET': { name: 'SECURE ASSET', phase: 'shooting', target: 'objective', exclHome: true, once: true, completes: 'endOfTurnControl', effect: 'flag:securedAsset' },
  'SABOTAGE': { name: 'SABOTAGE', phase: 'shooting', target: 'objective', exclHome: true, distinct: true, completes: 'endOfTurnControl', effect: 'flag:sabotage' },
  'EXTRACT RELIC': { name: 'SENSOR SWEEP', phase: 'shooting', target: 'objective', central: true, once: true, completes: 'endOfTurnControl', effect: 'sensorSweep' },
  'LOCATE AND DENY': { name: 'SENSOR SWEEP', phase: 'shooting', target: 'objective', central: true, once: true, completes: 'endOfTurnControl', effect: 'sensorSweep' },
  'DEATH TRAP': { name: 'BOOBY TRAP', phase: 'shooting', target: 'area', notOwnZone: true, distinct: true, completes: 'immediate', effect: 'state:trapped' },
  'SURVEIL THE FOE': { name: 'SURVEIL THE FOE', phase: 'shooting', target: 'enemyUnit', completes: 'immediate', effect: 'surveil' },
  'VANGUARD OPERATION': { name: 'VANGUARD OPERATION', phase: 'shooting', target: 'area', oppTerritory: true, once: true, completes: 'endOfTurnNoEnemyInArea', effect: 'flag:vanguardOp' },
};
function actionTargets(game, p, unit, primaryName) {
  const sp = ACTIONS[primaryName]; if (!sp) return [];
  const sc = game.scenario, M = game.mission; if (game.phase !== sp.phase || game.round < (sp.minRound || 1) || game.active !== p) return [];
  const ms = U.alive(unit), out = [];
  if (sp.target === 'enemyUnit') {
    const G = require('./geom'), env = game.env();
    for (const e of game.units) {
      if (e.owner === p || e.location !== 'battlefield' || !U.alive(e).length) continue;
      if ((M.surveilled || []).some(x => x.unit === e && x.turn === game.turn)) continue; // "that has not been surveilled this turn"
      if (!ms.some(a => U.alive(e).some(b => G.hdist(a, b) <= 18 && T.visible(a, b, env)))) continue;  // within 18" of and visible to your unit
      out.push({ type: 'unit', id: e.id });
    }
    return out;
  }
  if (sp.target === 'objective') {
    for (const o of sc.objectives || []) {
      if (sp.exclHome && isHome(o, p)) continue; if (sp.central && o.role !== 'central') continue;
      if (sp.notState && o.states && o.states[sp.notState] != null) continue;
      if (!ms.some(m => T.inRange(m, o, sc))) continue;
      if (sp.noOwnMarker && M.markers.some(k => k.owner === p && k.objId === o.id)) continue;
      out.push({ type: 'objective', id: o.id });
    }
  } else {
    for (const a of sc.areas || []) {
      if (sp.notOwnZone && game.inOwnZone && ms.some(m => game.inOwnZone(m, p))) continue;
      if (sp.oppTerritory && game.inTerritory && !ms.some(m => game.inTerritory(m, 1 - p))) continue;
      if (a.states && sp.effect.startsWith('state:') && a.states[sp.effect.slice(6)] === p) continue;
      if (!ms.some(m => T.inArea(m, a))) continue;
      out.push({ type: 'area', id: a.id });
    }
  }
  if (sp.effect === 'sensorSweep' && M.markers.length <= 1) return [];
  return out;
}
async function startMissionAction(game, p, unit, target) {
  const M = game.mission, sp = ACTIONS[M.primary]; if (!sp) return false;
  if (!actionTargets(game, p, unit, M.primary).some(t => t.type === target.type && t.id === target.id)) return false;
  const used = (M.usedTargets ||= {}); const k = p + ':' + game.turn + ':' + (sp.distinct ? 'ph' + game.phase + ':' : '') + (sp.distinct ? target.id : 'x');
  if (used[k] && sp.distinct) return false;
  const act = { name: sp.name, limit: sp.once ? 1 : 0, completes: 'endOfTurn',
    effect: async (g, u) => {
      const o = target.type === 'objective' ? g.scenario.objectives.find(x => x.id === target.id) : target.type === 'unit' ? g.units.find(x => x.id === target.id) : g.scenario.areas.find(x => x.id === target.id);
      if (sp.completes === 'endOfTurnControl' && !(o.controller === p && U.alive(u).some(m => T.inRange(m, o, g.scenario)))) return; // "si tu unidad controla ese objetivo"
      if (sp.completes === 'endOfTurnNoEnemyInArea' && g.units.some(e => e.owner !== p && e.location === 'battlefield' && U.alive(e).some(m => T.inArea(m, o)))) return;
      await applyEffect(g, p, u, o, target, sp);
    } };
  const ok = await game.startAction(unit, act, p); if (!ok) return false; used[k] = true;
  if (sp.completes === 'immediate') await act.effect(game, unit);
  return true;
}
async function applyEffect(g, p, u, o, target, sp) {
  const M = g.mission, e = sp.effect;
  if (e === 'surveil') { (M.surveilled ||= []).push({ p, turn: g.turn, unit: o }); await g.notify(`${o.name || 'Unidad enemiga'} queda «surveilled» hasta el final del turno.`, p); return; }
  if (e === 'marker' || e.startsWith('state:')) {
    if (e.startsWith('state:')) { (o.states ||= {})[e.slice(6)] = p; (o.stateTurn ||= {})[e.slice(6)] = g.turn; }
    (M.turnFlags ||= []).push({ p, turn: g.turn, flag: 'action:' + sp.name, unit: u });
    M.markers.push({ owner: p, objId: target.type === 'objective' ? o.id : null, areaId: target.type === 'area' ? o.id : null });
    await g.notify(`${u.name} completa «${sp.name}»: se coloca un marcador de operación` + (e.startsWith('state:') ? ` (${e.slice(6)})` : '') + '.', p);
  } else if (e.startsWith('flag:')) { g.tf(u)[e.slice(5)] = true; (M.turnFlags ||= []).push({ p, turn: g.turn, flag: e.slice(5), unit: u }); await g.notify(`${u.name} completa «${sp.name}».`, p); }
  else if (e === 'sensorSweep') {
    const opts = M.markers.filter(k => true); const pick = await g.ask('removeOperationMarker', p, { markers: opts }, () => opts[0]); const i = M.markers.indexOf(pick); if (i >= 0) M.markers.splice(i, 1);
    (M.turnFlags ||= []).push({ p, turn: g.turn, flag: 'sensorSweep', unit: u }); await g.notify(`${u.name} realiza un sensor sweep: se retira un marcador de operación.`, p);
  }
}

function install(game, primaryName, secondaryNames = []) {
  game.mission = { vp: [0, 0], primary: primaryName, secondary: secondaryNames, destroyedThisTurn: [], destroyedPrevTurn: [], snapCtl: [new Set(), new Set()], markers: [], turnFlags: [], manual: new Set(), log: [] };
  const M = game.mission; if (!game._init) { game._init = true; game.initDefaults(); }
  game.on('unitDestroyed', async (g, u) => {
    if (u.name === 'CANIS REX' && g.units.some(x => x.name === 'SIR HEKHTUR' && x.owner === u.owner && x !== u && U.alive(x).length)) return;   // v1.7 «Using Sir Hekhtur»: Canis Rex no se considera destruido hasta que Sir Hekhtur también lo esté (se contabiliza entonces con la destrucción de Sir Hekhtur)
    const killer = u.lastAttackerUnit || null; M.destroyedThisTurn.push({ owner: u.owner, name: u.name, round: g.round, unit: u, killer, killerInRange: !!(killer && killer.location === 'battlefield' && U.alive(killer).some(m => (g.scenario.objectives || []).some(o => T.inRange(m, o, g.scenario)))) });   // «destroyed … by a friendly unit that was within range of one or more objectives»: se evalúa en el momento de la destrucción (tiempo pasado)
    if (primaryName === 'CONSECRATE' && killer && killer.owner !== u.owner) (M.consecration ||= new Set()).add(killer); // «Each time a friendly unit destroys a unit, that friendly unit becomes a consecration unit.»
  });
  const C0 = () => CARDS[primaryName] || {};
  // SURVEIL THE FOE: «Each time a friendly unit ends a move within range of one objective that has any of your opponent's operation markers within range of it, remove those operation markers from the battlefield.»
  if (primaryName === 'SURVEIL THE FOE') game.on('unitMoved', async (g, u) => {
    for (const o of g.scenario.objectives || []) {
      if (!U.alive(u).some(m => T.inRange(m, o, g.scenario))) continue;
      const rem = M.markers.filter(k => k.objId === o.id && k.owner !== u.owner); if (!rem.length) continue;
      M.markers = M.markers.filter(k => !rem.includes(k)); await g.notify(`${u.name} termina su movimiento junto al objetivo ${o.id}: se retiran ${rem.length} marcador(es) de operación del rival.`, u.owner);
    }
  });
  // CONSECRATE: al final de tu turno, por cada unidad de consagración, puedes elegir un objetivo a su alcance (sin tu home) no consagrado.
  if (primaryName === 'CONSECRATE') game.on('missionEndOfTurn', async (g, p) => {
    for (const u of [...(M.consecration || [])].filter(x => x.owner === p)) {
      if (u.location !== 'battlefield' || !U.alive(u).length) { M.consecration.delete(u); continue; }
      const opts = (g.scenario.objectives || []).filter(o => !isHome(o, p) && !(o.states && o.states.consecrated != null) && U.alive(u).some(m => T.inRange(m, o, g.scenario)));
      if (!opts.length) continue;
      const pick = await g.ask('consecrateObjective', p, { unit: u, options: opts }, () => opts[0]); // decisión opcional: «you can select»
      if (!pick) continue; (pick.states ||= {}).consecrated = p; (pick.stateTurn ||= {}).consecrated = g.turn;
      M.markers.push({ owner: p, objId: pick.id, areaId: null }); M.consecration.delete(u);
      await g.notify(`${u.name} consagra el objetivo ${pick.id}: se coloca un marcador de operación a su alcance.`, p);
    }
  });
  // PUNISHMENT: START OF YOUR TURN: selecciona 1-3 unidades enemigas en el campo y a alcance de objetivos y/o que destruyeron unidades tuyas en el turno anterior; si no puedes, una unidad enemiga en el campo. Condenadas hasta el inicio de tu siguiente turno.
  if (primaryName === 'PUNISHMENT') game.on('startOfTurn', async (g, p) => {
    (M.condemned ||= {})[p] = [];
    const enemies = g.units.filter(e => e.owner !== p && e.location === 'battlefield' && U.alive(e).length);
    const prevKillers = new Set(M.destroyedThisTurn.filter(  /* aún sin rotar: es el turno anterior (el hook base rota después) */d => d.owner === p && d.killer).map(d => d.killer));
    const elig = enemies.filter(e => (g.scenario.objectives || []).some(o => U.alive(e).some(m => T.inRange(m, o, g.scenario))) || prevKillers.has(e));
    const pool = elig.length ? elig : enemies; if (!pool.length) return;
    const pick = await g.ask('selectCondemned', p, { options: pool, min: 1, max: elig.length ? 3 : 1 }, () => pool.slice(0, elig.length ? 3 : 1));
    M.condemned[p] = (Array.isArray(pick) ? pick : [pick]).filter(x => pool.includes(x)).slice(0, elig.length ? 3 : 1);
    if (!M.condemned[p].length) M.condemned[p] = pool.slice(0, 1);
    await g.notify('Condenadas hasta el inicio de tu próximo turno: ' + M.condemned[p].map(u => u.name).join(', ') + '.', p);
  });
  game.on('startOfTurn', async (g, p) => {
    const sc = g.scenario, onF = g.units.filter(u => u.location === 'battlefield' && U.alive(u).length);
    M.condSnap = new Set(Object.values(M.condemned || {}).flat().filter(u => onF.includes(u)));
    const inObj = (u, f) => (sc.objectives || []).some(o => f(o) && U.alive(u).some(m => T.inRange(m, o, sc)));
    M.startInRange = new Set(onF.filter(u => inObj(u, () => true)));
    M.startInRangeCentral = new Set(onF.filter(u => inObj(u, o => o.role === 'central')));
    M.startAreas = new Map(onF.map(u => [u, (sc.areas || []).filter(a => U.alive(u).some(m => T.inArea(m, a))).map(a => a.id)]));
  });
  // LOCATE AND DENY: START OF THE BATTLE: cinco áreas de terreno fuera de tu zona de despliegue, un marcador en cada una (si no, en todas las que haya).
  if (primaryName === 'LOCATE AND DENY') game.on('startOfBattle', async g => {
    for (const p of [0, 1]) {
      const areas = (g.scenario.areas || []).filter(a => !(g.areaPred && (a.poly || []).concat([T.centroid ? T.centroid(a) : a.poly[0]]).some(([x, y]) => g.areaPred('zone', p)(y, x))));
      if (!g.scenario.areas || !g.scenario.areas.length) { await g.notify('LOCATE AND DENY: el escenario no tiene áreas de terreno definidas; colocación de marcadores manual.', p); continue; }
      const n = Math.min(5, areas.length);
      const pick = areas.length > 5 ? await g.ask('selectAreas', p, { options: areas, count: 5 }, () => areas.slice(0, 5)) : areas;
      for (const a of (pick || areas).slice(0, n)) M.markers.push({ owner: p, objId: null, areaId: a.id });
      await g.notify(`Marcadores de operación colocados en ${n} área(s) de terreno.`, p);
    }
  });
  game.on('startOfTurn', async (g, p) => {
    M.destroyedPrevTurn = M.destroyedThisTurn; M.destroyedThisTurn = [];
    g.updateObjectives(); M.snapCtl[p] = new Set((g.scenario.objectives || []).filter(o => o.controller === p).map(o => o.id));
  });
  const card = () => CARDS[primaryName];
  async function score(slot, p) {
    const c = card(); if (!c) return;
    for (const sec of c.scoring || []) {
      if (!timing(sec.section)(game.round)) continue;
      const when = sec.when ? whenSlot(sec.when) : 'end';
      if (slot === 'end') { if (sec.when) continue; } else if (when !== slot && !(slot === 'turn' && when === 'command' && game.round === 5)) continue;
      // 5ª ronda: la puntuación de 'command' se hace al final del turno
      // «OR» = alternativas excluyentes: se puntúa solo la mejor de las que se cumplen (grupo = ítem base + sus «OR»); los ítems «cumulative» suman si el anterior puntuó.
      let prevScored = false; const groups = [];
      for (const it of sec.items) { if (it.combine === 'OR' && groups.length) groups[groups.length - 1].push(it); else groups.push([it]); }
      for (const grp of groups) {
        const cands = [];
        for (const it of grp) {
          const key = c.cardIds?.[0] + '|' + it.text; const n = evalItem(game, p, it.text, M.snapCtl[p]);
          if (n === null) { if (!M.manual.has(key)) { M.manual.add(key); await game.notify(`Misión ${primaryName}: condición sin automatizar → «${it.text}» (${it.vp} PV). Revisión manual.`, p); } continue; }
          if (it.cumulative && !prevScored) continue;
          if (n > 0) cands.push({ it, vp: n * it.vp });
        }
        const best = cands.sort((x, y) => y.vp - x.vp)[0]; prevScored = !!best;
        if (best) { M.vp[p] += best.vp; M.log.push({ round: game.round, p, text: best.it.text, vp: best.vp }); await game.notify(`Misión ${primaryName}: +${best.vp} PV (${best.it.text})`, p); }
      }
    }
  }
  game.on('missionEndOfCommand', async (g, p) => { if (g.round < 5) await score('command', p); });
  game.on('missionEndOfTurn', async (g, p) => {
    await score('turn', p); await score('anyTurn', p); await score('anyTurn', 1 - p); // «End of a turn»: puntúa también el rival en el turno ajeno
  });
  game.on('endOfBattle', async g => { g.updateObjectives(); for (const p of [0, 1]) await score('end', p); });
  return M;
}
module.exports = { actionTargets, startMissionAction, ACTIONS, install, CARDS, evalItem, timing, whenSlot };
