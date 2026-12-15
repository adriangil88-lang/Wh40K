'use strict';
// Misiones secundarias 11ª ed. (Event Companion v1.2 p3: pasos 6, 14 y reglas de cartas).
// - Fixed: dos cartas Fixed boca arriba, nunca se descartan, máx. 20 PV por carta Fixed.
// - Tactical: robar dos al inicio de TU fase de mando; (1 vez por batalla) al final de tu fase de mando, 1CP: descartar una activa y robar una.
// - Final de cada turno (empieza el jugador activo): 1º puntúas las condiciones cumplidas (Tactical: la carta se descarta, está lograda);
//   2º si es tu turno y usas Tactical puedes descartar una o más activas y ganas 1CP.
// - "When Drawn" solo se aplica con Tactical. "cumulative": PV de ambas; "or": solo una de las condiciones (o la normal) -> el jugador toma la mejor.
// - Máx. 15PV por ronda de batalla de secundarias, 45PV en total; 20PV por carta Fixed.
const U = require('./unit'), T = require('./terrain'), M = require('./missions');
const CARDS = M.CARDS;
// Solo las variantes vigentes (B) de las cartas; las antiguas (Establish Locus, Storm Hostile Objective, Cull the Horde, versiones FIXED/TACTICAL previas) quedan excluidas.
const KEYS = {
  'ASSASSINATION': 'ASSASSINATION [variante B: carta verde/azul]',
  'BRING IT DOWN': 'BRING IT DOWN [variante B: carta roja/azul]',
  'CLEANSE': 'CLEANSE [variante B: carta roja/azul]',
  'BEHIND ENEMY LINES': 'BEHIND ENEMY LINES [variante B: carta roja/azul]',
  'OVERWHELMING FORCE': 'OVERWHELMING FORCE [variante B: carta verde]',
  'ENGAGE ON ALL FRONTS': 'ENGAGE ON ALL FRONTS (FIXED/TACTICAL)',
  'DEFEND STRONGHOLD': 'DEFEND STRONGHOLD', 'OUTFLANK': 'OUTFLANK', 'BEACON': 'BEACON', 'A TEMPTING TARGET': 'A TEMPTING TARGET',
  'A GRIEVOUS BLOW': 'A GRIEVOUS BLOW', 'BURDEN OF TRUST': 'BURDEN OF TRUST', 'DISPLAY OF MIGHT': 'DISPLAY OF MIGHT', 'NO PRISONERS': 'NO PRISONERS', 'PLUNDER': 'PLUNDER',
  'FORWARD POSITION': 'FORWARD POSITION', 'CENTRE GROUND': 'CENTRE GROUND', "SECURE NO MAN'S LAND": "SECURE NO MAN'S LAND",
};
const MISSING = []; // las 18 cartas transcritas (las 5 últimas desde las imágenes de cartas 11ª + Wahapedia; no estaban en los archivos del usuario)
const card = n => CARDS[KEYS[n]];
const isFixedCard = n => /FIXED/.test((card(n) || {}).kind || '');
const DECK = Object.keys(KEYS);
const FIXED_ELIGIBLE = DECK.filter(isFixedCard);

const isHome = (o, p) => o.role === 'home' + p;
const alive = u => u.location === 'battlefield' && U.alive(u).length > 0;
const hasKw = (m, k) => U.modelKw(m).includes(k) || ((m.unit && m.unit.keywords) || []).includes(k);

function shuffle(a, dice) { const r = a.slice(); for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(((dice.d6() - 1) * 6 + (dice.d6() - 1)) / 36 * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; }

// ---- Estado por jugador ----
function mkState() { return { mode: 'tactical', fixed: [], deck: [], active: [], discard: [], achieved: [], rerollUsed: false, vpRound: {}, vpTotal: 0, vpCard: {}, beacon: null, target: null, log: [] }; }

function install(game, opts = {}) {
  const S = game.secondaries = { st: [mkState(), mkState()], modelsDestroyed: [], deckNames: opts.deck || DECK, setup: false };
  const ST = S.st, MS = game.mission || (game.mission = { vp: [0, 0], markers: [], destroyedThisTurn: [] });
  MS.secVP ||= [0, 0];
  const dice = game.dice;
  const note = (m, p) => game.notify(m, p);

  // --- seguimiento por modelo (CHARACTER / W>=10) ---
  game.on('modelDestroyed', async (g, m) => { S.modelsDestroyed.push({ owner: m.unit.owner, turn: g.turn, round: g.round, chara: hasKw(m, 'CHARACTER'), W: (m.prof && m.prof.W) || 0, id: m.id }); });
  game.on('startOfTurn', async g => { S.startTurnChars = null; });
  const thisTurn = (owner) => S.modelsDestroyed.filter(d => d.owner === owner && d.turn === game.turn);

  // --- Paso 6: selección de secundarias (en secreto, luego se revelan) ---
  S.choose = async function () {
    const picks = [];
    for (const p of [0, 1]) {
      const mode = await game.ask('secondaryMode', p, { options: ['tactical', 'fixed'], fixedEligible: FIXED_ELIGIBLE }, () => 'tactical');
      const st = ST[p]; st.mode = mode === 'fixed' ? 'fixed' : 'tactical';
      if (st.mode === 'fixed') {
        const f = await game.ask('selectFixedMissions', p, { options: FIXED_ELIGIBLE, count: 2 }, () => FIXED_ELIGIBLE.slice(0, 2));
        st.fixed = (Array.isArray(f) ? f : [f]).filter(n => FIXED_ELIGIBLE.includes(n)).filter((n, i, a) => a.indexOf(n) === i).slice(0, 2);
        if (st.fixed.length < 2) for (const n of FIXED_ELIGIBLE) if (st.fixed.length < 2 && !st.fixed.includes(n)) st.fixed.push(n);
        st.active = st.fixed.slice();
      } else st.deck = shuffle(S.deckNames.slice(), dice);
      picks.push(p);
    }
    for (const p of [0, 1]) await note(`Secundarias reveladas — J${p + 1}: ${ST[p].mode === 'fixed' ? 'Fixed (' + ST[p].fixed.join(' + ') + ')' : 'Tactical'}.`, p);
    S.setup = true;
  };

  // --- Roba de cartas + "When Drawn" (solo Tactical) ---
  async function draw(p, n, depth = 0) {
    const st = ST[p];
    for (let i = 0; i < n; i++) {
      const c = st.deck.shift(); if (!c) { await note('El mazo de secundarias está vacío.', p); return; }
      st.active.push(c); await note(`Robas la secundaria «${c}».`, p);
      await whenDrawn(p, c, depth);
    }
  }
  const enemyBig = p => game.units.some(u => u.owner !== p && alive(u) && U.alive(u).some(m => ((m.prof && m.prof.W) || 0) >= 10));
  async function whenDrawn(p, c, depth) {
    const st = ST[p], opp = 1 - p; if (depth > 20) return;
    const redraw = async (shuffleBack) => {
      st.active.splice(st.active.indexOf(c), 1);
      if (shuffleBack) { st.deck.push(c); st.deck = shuffle(st.deck, dice); } else st.discard.push(c);
      await draw(p, 1, depth + 1);
    };
    if (c === 'BRING IT DOWN' && !enemyBig(p)) {
      if (await game.ask('whenDrawnDiscard', p, { card: c, text: card(c).when_drawn }, () => true)) { await note('Descartas «BRING IT DOWN» y robas una nueva (When Drawn).', p); await redraw(false); }
    } else if (c === 'DEFEND STRONGHOLD' && game.round === 1) {   // la carta dice «draw one new Secondary Mission card» (sin «you can»): obligatorio
      await note('«DEFEND STRONGHOLD» en la primera ronda: robas una nueva carta y barajas esta de nuevo en el mazo (When Drawn, obligatorio).', p); await redraw(true);
    } else if (['BEHIND ENEMY LINES', 'FORWARD POSITION'].includes(c) && game.round === 1) {
      if (await game.ask('whenDrawnRedraw', p, { card: c, text: card(c).when_drawn }, () => true)) { await note(`Robas una nueva carta y barajas «${c}» de nuevo en el mazo (When Drawn).`, p); await redraw(true); }
    } else if ((c === 'CLEANSE' && st.active.includes('PLUNDER')) || (c === 'PLUNDER' && st.active.includes('CLEANSE'))) {
      if (await game.ask('whenDrawnRedraw', p, { card: c, text: card(c).when_drawn }, () => true)) { await redraw(true); }
    } else if (c === 'A GRIEVOUS BLOW' && !game.units.some(u => u.owner !== p && alive(u) && (u.startingStrength || 0) >= 13)) {
      if (await game.ask('whenDrawnDiscard', p, { card: c, text: card(c).when_drawn }, () => true)) { await note('Descartas «A GRIEVOUS BLOW» y robas una nueva (When Drawn).', p); await redraw(false); }
    } else if (c === 'BURDEN OF TRUST') { await selectGuards(p);
    } else if (c === 'BEACON') {
      const opts2 = game.units.filter(u => u.owner === p && (alive(u) || (u.location === 'embarked' && u.embarkedIn && alive(u.embarkedIn))));
      if (!opts2.length) { st.beacon = null; return; }
      const pick = await game.ask('selectBeacon', p, { options: opts2 }, () => opts2[0]);
      st.beacon = opts2.includes(pick) ? pick : opts2[0]; await note(`Unidad baliza: ${st.beacon.name}.`, p);
    } else if (c === 'A TEMPTING TARGET') {
      const nml = noMansLand(); const opts2 = (game.scenario.objectives || []).filter(o => !['home0', 'home1'].includes(o.role) && nml(o));
      if (!opts2.length) { st.target = null; return; }
      const pick = await game.ask('selectTemptingTarget', opp, { forPlayer: p, options: opts2 }, () => opts2[0]); // la elige el RIVAL
      st.target = opts2.includes(pick) ? pick : opts2[0]; await note(`Objetivo tentador de J${p + 1}: ${st.target.id} (elegido por el rival).`, opp);
    }
  }
  // "No Man's Land": región del campo que no está en el despliegue de ninguno de los dos jugadores (coordenadas de página = transposición del motor).
  function noMansLand() { return o => !(game.areaPred && (game.areaPred('zone', 0)(o.y, o.x) || game.areaPred('zone', 1)(o.y, o.x))); }

  game.on('startOfCommand', async (g, p) => { const st = ST[p]; if (S.setup && st.mode === 'tactical') { await draw(p, 2); } });
  // (Una vez por batalla) al final de tu fase de mando: 1CP -> descartar una activa y robar una.
  game.on('endOfCommand', async (g, p) => {
    const st = ST[p]; if (!S.setup || st.mode !== 'tactical' || st.rerollUsed || !st.active.length || g.players[p].cp < 1) return;
    const pick = await g.ask('secondaryReplace', p, { options: st.active, cost: 1 }, () => null);
    if (!pick || !st.active.includes(pick)) return;
    st.rerollUsed = true; g.players[p].cp -= 1; st.active.splice(st.active.indexOf(pick), 1); st.discard.push(pick);
    await note(`Gastas 1CP: descartas «${pick}» y robas una nueva secundaria.`, p); await draw(p, 1);
  });

  // ---- Evaluación de condiciones ----
  const objsNml = () => { const nml = noMansLand(); return (game.scenario.objectives || []).filter(nml); };
  function evalSec(p, text, name, st) {
    const t = text.replace(/\s+/g, ' ').trim(), opp = 1 - p, sc = game.scenario, G = require('./geom');
    const my = game.units.filter(u => u.owner === p && alive(u)), their = game.units.filter(u => u.owner === opp && alive(u));
    const okU = u => !U.unitHas(u, 'AIRCRAFT') && !u.battleShocked;
    // ASSASSINATION
    if (t === 'For each enemy CHARACTER model destroyed this turn.') return thisTurn(opp).filter(d => d.chara).length;
    if (t === 'For each of those models with a W of 4 or more.') return thisTurn(opp).filter(d => d.chara && d.W >= 4).length;
    if (t === 'One or more enemy CHARACTER models were destroyed this turn.') return thisTurn(opp).some(d => d.chara) ? 1 : 0;
    if (t === 'All enemy CHARACTER models have been destroyed during the battle.') {
      const all = S.modelsDestroyed.filter(d => d.owner === opp && d.chara).length;
      const left = game.units.filter(u => u.owner === opp).some(u => (u.models || []).some(m => !m.destroyed && hasKw(m, 'CHARACTER')));
      return all > 0 && !left ? 1 : 0;
    }
    // BRING IT DOWN
    if (t === 'For each enemy model with a Wounds characteristic of 10 or more that is destroyed this turn.') return thisTurn(opp).filter(d => d.W >= 10).length;
    if (t === 'One or more enemy models with a Wounds characteristic of 10 or more were destroyed this turn.') return thisTurn(opp).some(d => d.W >= 10) ? 1 : 0;
    // OVERWHELMING FORCE (máx. 5PV)
    if (t === 'For each enemy unit that started the turn within range of one or more objectives and is destroyed.') return (MS.destroyedThisTurn || []).filter(d => d.owner === opp && d.unit && (MS.startInRange || new Set()).has(d.unit)).length;
    // ENGAGE ON ALL FRONTS: presencia en cuadrantes (unidades enteras en un cuadrante y a >6" del centro; sin AIRCRAFT ni battle-shocked)
    let m;
    if ((m = /^You have a presence in (two|three|four) table quarters\.$/.exec(t))) {
      const need = { two: 2, three: 3, four: 4 }[m[1]], cx = sc.board.w / 2, cy = sc.board.h / 2, qs = new Set();
      for (const u of my.filter(okU)) {
        const ms = U.alive(u); if (ms.some(mm => G.hdist(mm, { x: cx, y: cy, r: 0 }) <= 6)) continue;
        const q = new Set(ms.flatMap(mm => [[mm.x, mm.y], ...[0, 1, 2, 3, 4, 5, 6, 7].map(i => [mm.x + mm.r * Math.cos(i * Math.PI / 4), mm.y + mm.r * Math.sin(i * Math.PI / 4)])]).map(([x, y]) => (x < cx ? 0 : 1) + (y < cy ? 0 : 2)));
        if (q.size === 1) qs.add([...q][0]);
      }
      return qs.size >= need ? 1 : 0;
    }
    // A GRIEVOUS BLOW
    if (t === 'For each enemy unit with a starting strength of 13 or more that is destroyed this turn.') return (MS.destroyedThisTurn || []).filter(d => d.owner === opp && d.unit && (d.unit.startingStrength || 0) >= 13).length;
    if (t === 'One or more enemy units with a starting strength of 13 or more were destroyed this turn.') return (MS.destroyedThisTurn || []).some(d => d.owner === opp && d.unit && (d.unit.startingStrength || 0) >= 13) ? 1 : 0;
    // NO PRISONERS
    if (t === 'For each enemy unit destroyed this turn.') return (MS.destroyedThisTurn || []).filter(d => d.owner === opp).length;
    // BURDEN OF TRUST
    if (t === 'For each objective guarded by your army.') return guarded(p).length;
    // DISPLAY OF MIGHT
    if (t === "There are more friendly units than enemy units (excluding AIRCRAFT and battle-shocked units) wholly within No Man's Land.") {
      const nml = (x, y) => !(game.areaPred('zone', 0)(x, y) || game.areaPred('zone', 1)(x, y)), inN = us => us.filter(okU).filter(u => game.unitWhollyWithin(U.alive(u), nml)).length;
      return inN(my) > inN(their) ? 1 : 0;
    }
    // PLUNDER
    if (t === 'A terrain area was plundered this turn.') return (MS.turnFlags || []).some(x => x.p === p && x.turn === game.turn && x.flag === 'plundered') ? 1 : 0;
    // BEACON
    if (t === 'Your beacon unit is on the battlefield and not within your deployment zone.') return st.beacon && alive(st.beacon) && !game.unitWithin(U.alive(st.beacon), game.areaPred('zone', p)) ? 1 : 0;
    if (t === 'Your beacon unit is on the battlefield and not within your territory.') return st.beacon && alive(st.beacon) && !game.unitWithin(U.alive(st.beacon), game.areaPred('terr', p)) ? 1 : 0;
    // CENTRE GROUND
    const cen = { x: sc.board.w / 2, y: sc.board.h / 2, r: 0 }, near = (u, d) => U.alive(u).some(mm => G.hdist(mm, cen) <= d);
    if (t.startsWith('One or more friendly units (excluding AIRCRAFT and battle-shocked units) are within 3" of the centre of the battlefield, and no enemy units are within')) {
      const d = /within (\d)" of the centre of the battlefield\.$/.exec(t)[1] | 0;
      return my.filter(okU).some(u => near(u, 3)) && !their.some(u => near(u, d)) ? 1 : 0;
    }
    // SECURE NO MAN'S LAND
    if (t === "You control two or more objectives within No Man's Land (excluding your home objective).") return objsNml().filter(o => o.controller === p && !isHome(o, p)).length >= 2 ? 1 : 0;
    // DEFEND STRONGHOLD (faltaba: evalItem devolvía null → la carta nunca puntuaba)
    if (t === 'You control your home objective.') return (sc.objectives || []).some(o => isHome(o, p) && o.controller === p) ? 1 : 0;
    // A TEMPTING TARGET
    if (t === 'You control your tempting target.') return st.target && st.target.controller === p ? 1 : 0;
    // CLEANSE
    if (t === 'One objective was cleansed by your army this turn.') return cleansedThisTurn(p) === 1 ? 1 : 0;
    if (t === 'Two or more objectives were cleansed by your army this turn.') return cleansedThisTurn(p) >= 2 ? 1 : 0;
    // DEFEND STRONGHOLD / FORWARD POSITION / OUTFLANK / BEHIND ENEMY LINES / zonas: reutilizan evalItem (snap vacío: solo dependen de estado actual)
    return M.evalItem(game, p, text, MS.snapCtl ? MS.snapCtl[p] : new Set());
  }
  const cleansedThisTurn = p => (MS.turnFlags || []).filter(x => x.p === p && x.turn === game.turn && x.flag === 'cleansed').length;

  S.evalSec = evalSec;   // expuesto para el censo/oráculo de misiones
  // ---- Puntuación ----
  function sectionsFor(st, name) {
    const c = card(name); const modeTag = st.mode === 'fixed' ? 'FIXED' : 'TACTICAL';
    return (c.scoring || []).filter(s => !/FIXED|TACTICAL/.test(s.section) || s.section.includes(modeTag));
  }
  function slotOk(sec, p, active) {
    const w = (sec.when || 'End of your turn').toLowerCase();
    if (/command phase/.test(w)) return false;
    if (/opponent's turn/.test(w)) return !active;                // «End of your opponent's turn or the end of the fifth battle round (whichever comes first)»
    if (/either player|end of a turn/.test(w)) return true;
    if (/end of your turn/.test(w)) return active;
    if (/while this card is active/.test(w)) return true;
    return active;
  }
  async function scoreCard(p, name, active) {
    const st = ST[p], c = card(name); let got = 0, achieved = false;
    for (const sec of sectionsFor(st, name)) {
      if (!M.timing(sec.section)(game.round)) continue;
      if (!slotOk(sec, p, active)) continue;
      // (cumulative suma; or: solo una condición — el jugador toma la mejor)
      let base = 0, sectVP = 0, bestOr = 0, baseMet = false, prevMet = false;
      const orBest = [];
      for (const it of sec.items) {
        const n = evalSec(p, it.text, name, st); if (n === null || n === undefined) { await note(`Secundaria ${name}: condición sin automatizar → «${it.text}». Revisión manual.`, p); continue; }
        let vp = n * it.vp; if (it.max_vp) vp = Math.min(vp, it.max_vp);
        if (it.combine === 'OR') { if (n > 0) orBest.push(vp); continue; }
        if (it.cumulative) { if (prevMet && n > 0) sectVP += vp; continue; }
        prevMet = n > 0; if (n > 0) { sectVP += vp; baseMet = true; }
      }
      // "or": solo se puede ganar una de ellas O la normal -> la mayor
      if (orBest.length) sectVP = Math.max(sectVP, ...orBest);
      if (sectVP > 0) got += sectVP, achieved = true;
    }
    if (got > 0) await award(p, name, got);
    return achieved;
  }
  async function award(p, name, vp) {
    const st = ST[p]; let g = vp;
    if (st.mode === 'fixed') g = Math.min(g, 20 - (st.vpCard[name] || 0));                 // máx. 20PV por carta Fixed
    const r = game.round, room = 15 - (st.vpRound[r] || 0); g = Math.max(0, Math.min(g, room, 45 - st.vpTotal));   // 15PV/ronda y 45PV en total
    st.vpCard[name] = (st.vpCard[name] || 0) + g; st.vpRound[r] = (st.vpRound[r] || 0) + g; st.vpTotal += g; MS.secVP[p] += g;
    st.log.push({ round: r, turn: game.turn, card: name, vp: g, raw: vp });
    await note(`Secundaria «${name}»: +${g} PV${g < vp ? ` (limitado de ${vp} por los máximos)` : ''}.`, p);
  }
  // Fin de turno: empieza el jugador activo.
  game.on('missionEndOfTurn', async (g, p) => {
    if (!S.setup) return;
    for (const who of [p, 1 - p]) {
      const st = ST[who], active = who === p;
      for (const name of st.active.slice()) {
        const ok = await scoreCard(who, name, active);
        if (ok && st.mode === 'tactical') { st.active.splice(st.active.indexOf(name), 1); st.achieved.push(name); await note(`«${name}» lograda: se descarta.`, who); }
      }
      if (active && st.mode === 'tactical' && st.active.length) {
        const drop = await g.ask('secondaryDiscard', who, { options: st.active }, () => []);          // «puedes descartar una o más» (+1CP)
        const list = (Array.isArray(drop) ? drop : drop ? [drop] : []).filter(n => st.active.includes(n));
        if (list.length) { for (const n of list) { st.active.splice(st.active.indexOf(n), 1); st.discard.push(n); } g._cpRule = true; g.players[who].cp += 1; g._cpRule = false; await note(`Descartas ${list.join(', ')}: ganas 1CP.`, who); }
      }
    }
  });

  // ---- BURDEN OF TRUST: "guard" ----
  const guarded = p => { const st = ST[p], sc = game.scenario; return (st.guards || []).filter(g => { const o = (sc.objectives || []).find(x => x.id === g.objId); return o && o.controller === p && alive(g.unit) && U.alive(g.unit).some(m => T.inRange(m, o, sc)); }); };
  async function selectGuards(p) {
    const st = ST[p], sc = game.scenario; st.guards = [];
    const units = game.units.filter(u => u.owner === p && alive(u)); if (!units.length) return;
    for (const o of sc.objectives || []) {
      const pick = await game.ask('selectGuard', p, { objective: o, options: units }, () => null);   // «you can select»: opcional por objetivo
      if (pick && units.includes(pick)) { st.guards.push({ objId: o.id, unit: pick }); await note(`${pick.name} guarda el objetivo ${o.id} hasta el inicio de tu próximo turno.`, p); }
    }
  }
  game.on('startOfTurn', async (g, p) => { const st = ST[p]; if (S.setup && st.mode === 'tactical' && st.active.includes('BURDEN OF TRUST')) await selectGuards(p); else st.guards = []; });
  // ---- Acción PLUNDER: una unidad dentro de un área de terreno que no está dentro de tu territorio (FAQ: se refiere al área) ----
  S.plunderTargets = (p, unit) => {
    if (!ST[p].active.includes('PLUNDER') || game.phase !== 'shooting' || game.active !== p) return [];
    if ((MS.turnFlags || []).some(x => x.p === p && x.turn === game.turn && x.flag === 'plundered')) return [];      // una vez por turno
    const terr = game.areaPred('terr', p);
    return (game.scenario.areas || []).filter(a => U.alive(unit).some(m => T.inArea(m, a)) && !(a.poly || []).some(([x, y]) => terr(y, x))).map(a => ({ type: 'area', id: a.id }));
  };
  S.startPlunder = async (p, unit, target) => {
    if (!S.plunderTargets(p, unit).some(t => t.id === target.id)) return false;
    const act = { name: 'PLUNDER', limit: 1, completes: 'immediate', effect: async () => {} };
    const ok = await game.startAction(unit, act, p); if (!ok) return false;
    const a = game.scenario.areas.find(x => x.id === target.id); (a.states ||= {}).plundered = p; (MS.turnFlags ||= []).push({ p, turn: game.turn, flag: 'plundered', unit });
    await note(`${unit.name} saquea el área de terreno ${a.id}.`, p); return true;
  };
  // ---- Acción CLEANSE (cualquier unidad amiga a alcance de un objetivo distinto, salvo el hogar propio) ----
  S.cleanseTargets = (p, unit) => {
    const st = ST[p]; if (!st.active.includes('CLEANSE') || game.phase !== 'shooting' || game.active !== p) return [];
    const sc = game.scenario, used = (MS.cleanseUsed ||= {});
    return (sc.objectives || []).filter(o => !isHome(o, p) && U.alive(unit).some(m => T.inRange(m, o, sc)) && !used[p + ':' + game.turn + ':' + o.id]).map(o => ({ type: 'objective', id: o.id }));
  };
  S.startCleanse = async (p, unit, target) => {
    if (!S.cleanseTargets(p, unit).some(t => t.id === target.id)) return false;
    const act = { name: 'CLEANSE', limit: 0, completes: 'endOfTurn', effect: async (g, u) => {
      const o = g.scenario.objectives.find(x => x.id === target.id);
      if (!(o.controller === p && T.controlLevels(o, g.units, g.scenario).ctl[p].has(u))) return;         // COMPLETES: fin de tu turno, si esa unidad está «controlling» ese objetivo (14.02: en rango y con algún modelo OC≥1)
      (o.states ||= {}).cleansed = p; (MS.turnFlags ||= []).push({ p, turn: g.turn, flag: 'cleansed', unit: u }); await note(`${u.name} limpia el objetivo ${o.id}.`, p);
    } };
    const ok = await game.startAction(unit, act, p); if (ok) (MS.cleanseUsed ||= {})[p + ':' + game.turn + ':' + target.id] = true; return ok;
  };
  return S;
}
module.exports = { install, DECK, FIXED_ELIGIBLE, MISSING, KEYS, card };
