// Reglas de ejército por facción (texto: armyrules/army_rules_11e.json, Wahapedia 11ª / app v2.7.1).
'use strict';
const U = require('./unit'), E = require('./effects');
const factionAb = (u, name) => ((u.sheet && u.sheet.rules && u.sheet.rules.faction) || []).some(a => String(a).toLowerCase() === name.toLowerCase());
const nk = s => String(s).toUpperCase().replace(/[^A-Z ]/g, '');
const allHave = (game, p, kw) => { const us = game.units.filter(u => u.owner === p); return us.length > 0 && us.every(u => [...U.unitKeywords(u)].some(k => nk(k) === nk(kw))); };
const addState = (game, unit, p, flag, duration, label) => { const eff = { ops: [{ k: 'unit.flag', flag }], target: unit, player: p, stratagem: label, undo: [], duration, turn: game.turn }; game.activeEffects = game.activeEffects || []; game.activeEffects.push(eff); E.applyOps(game, eff); return eff; };

// Curación (ejemplo del texto): cada herida curada restaura una herida perdida de un modelo o devuelve un modelo destruido con 1 herida; prioridad por defecto: modelos heridos, luego devolver.
async function reanimate(game, u, p, o = {}) {
  if (o.fixed) { let h = 0; for (let i = 0; i < o.fixed; i++) { const hurt = U.alive(u).filter(m => m.wounds < m.prof.W); if (hurt.length) { hurt[0].wounds++; h++; } } await game.notify(`Reanimation Protocols de ${u.name}: ${h} herida(s) adicional(es) restaurada(s).`, p); return; }   // «reanimates an additional N wound(s)»
  let n = game.dice.expr('D3'); const rr = (u.sheet && u.sheet.rules.abilities || []).some(a => /^their number is legion$/i.test(a.name));
  if (rr && n < 3) { if (await game.ask('reanimateReroll', p, { unit: u, value: n }, () => true)) n = game.dice.expr('D3'); }
  if (game.reanimBonus && game.reanimBonus.length) for (const f of game.reanimBonus) { const k = f(u) || 0; for (let i = 0; i < k; i++) { const x = game.dice.expr('D3'); n += x; await game.notify(`Nanoscarab Reanimation Beam: ${u.name} cura ${x} herida(s) adicional(es).`, p); } }   // «heals an additional D3 wounds»
  if (o.charBonus && U.unitKeywords(u).has('NECRONS') && U.alive(u).some(U.isChar)) n += 1;   // «D3+1 wounds if a NECRONS CHARACTER is leading your unit»
  let healed = 0, back = 0;
  for (let i = 0; i < n; i++) {
    const hurt = U.alive(u).filter(m => m.wounds < m.prof.W), dead = u.models.filter(m => m.destroyed);
    if (hurt.length) { const m = hurt[0]; m.wounds++; healed++; }
    else if (dead.length && u.location !== 'battlefield') { const m = dead[0]; m.destroyed = false; m.wounds = 1; m.pendingRemoval = false; m.onBattlefield = false; back++; }   // en Reservas: sin colocar
    else if (dead.length) { const m = dead[0]; const pos = require('./effects').returnSlot(game, u, m); if (!pos) break; m.x = pos.x; m.y = pos.y; m.destroyed = false; m.wounds = 1; m.onBattlefield = true; m.pendingRemoval = false; back++; }
    else break;
  }
  await game.notify(`Reanimation Protocols de ${u.name}: ${n} heridas reanimadas (${healed} restauradas, ${back} modelos devueltos con 1 herida).`, p);
}
function install(game) {
  game.reanimate = (u, p, o) => reanimate(game, u, p, o);
  if (game._armyInstalled) return; game._armyInstalled = true;
  // Strategic Commander (errata v1.7, 9-dic-2026): «At the start of the battle round, if a model with this ability is your WARLORD, gain 1CP.» (sin PC mientras el WARLORD esté destruido)
  game.on('startOfRound', async g => { for (const p of [0, 1]) { const pl = g.players[p], w = pl.warlord, wu = pl.warlordUnit; if (!w || !wu || w.destroyed) continue;
    const comp = wu.components && wu.components.find(c => c.models && c.models.includes(w)), src = comp && comp.unit ? comp.unit : wu;
    const has = ((src.sheet && src.sheet.rules && src.sheet.rules.faction) || []).some(f => /^strategic commander$/i.test(String(f && f.name || f).trim())) || (src.flags && src.flags.strategicCommander);
    if (has) { pl.cp += 1; await g.notify(`Strategic Commander: tu WARLORD (${wu.name}) tiene esta habilidad; ganas 1 CP.`, p); } } });
  game.on('startOfPhase', async g => { g._baObjSnap = new Map(); if (g.scenario && g.scenario.boarding && g.objectivesInRange) for (const u of g.units) if (U.alive(u).length && u.location === 'battlefield') g._baObjSnap.set(u.id, g.objectivesInRange(u).slice()); });   // «within range of an objective marker at the start of the phase» (Bathed in Blood / Blood Rite)
  game.on('startOfPhase', async g => { g._unravelSnap = new Set(g.units.filter(u => u.flags && u.flags.unravelling).map(u => u.id)); });   // «unravelling at the start of the phase» (Mass Transmogrification)
  game.on('unitDestroyed', async (g, dead) => { if (!dead || !g.offerStratagemWindow || !['shooting', 'fight'].includes(g.phase)) return; const mm = dead.models.find(m => m.killedByAtk && m.killedByAtk.attackerUnit); const k = mm && mm.killedByAtk.attackerUnit; if (!k || k.owner === dead.owner || k.owner !== g.active || !U.alive(k).length || !U.unitKeywords(k).has('MONSTER') || !U.unitKeywords(k).has('NECRONS')) return;
    await g.offerStratagemWindow('necrons.monsterKill', k.owner, { unit: k, dead, wasUnravelling: !!(g._unravelSnap && g._unravelSnap.has(dead.id)) }); });
  game.on('unitDestroyed', async (g, dead) => { if (!dead || !g.offerStratagemWindow || !['shooting', 'fight'].includes(g.phase)) return; const mm = dead.models.find(m => m.killedByAtk && m.killedByAtk.attackerUnit); const k = mm && mm.killedByAtk.attackerUnit; if (!k || k.owner === dead.owner || k.owner !== g.active || !U.alive(k).length) return;
    await g.offerStratagemWindow('mine.destroyedByEnemy', dead.owner, { dead, attacker: k, active: k.owner, destroyedKw: [...(dead.keywords || []), ...dead.models.flatMap(m => m.keywords || [])] }); });   // «just after an enemy unit destroys a … unit from your army» (Vaul's Vengeance)
  game.on('unitDestroyed', async (g, dead) => { if (!dead || !g.offerStratagemWindow || !['shooting', 'fight'].includes(g.phase)) return; const mm = dead.models.find(m => m.killedByAtk && m.killedByAtk.attackerUnit); const k = mm && mm.killedByAtk.attackerUnit; if (!k || k.owner === dead.owner || k.owner !== g.active || !U.alive(k).length) return;
    await g.offerStratagemWindow('unit.ownKill', k.owner, { unit: k, dead, active: k.owner }); });   // «just after a friendly unit destroys an enemy unit» (Unbound Arrogance / Sustained By Agony)
  game.on('startOfMovement', async (g, who) => { for (const u of g.units.filter(x => x.owner === g.active && x.flags && x.flags.mustIngress && x.location === 'reserves' && U.alive(x).length)) { if (!g.canIngress(u)) continue; u.flags.mustIngress = false; await g.notify(`${u.name} debe hacer ahora su ingress move.`, u.owner); await g.ingressMove(u, u.owner); } });   // llegada forzada (Orbital Teleportarium)
  game.on('endOfPhase', async (g, ph, who) => { if (ph !== 'movement') return; for (const u of g.units) if (u.flags && u.flags.dsUntilMove != null && u.owner === who && g.turn > u.flags.dsUntilMove) { delete u.flags.dsUntilMove; for (const m of u.models) if (m.mods) delete m.mods.deepStrike; } });   // Deep Strike concedido hasta el final de tu próxima fase de Movimiento
  const turnCheck = async g => { for (const o of g.scenario.objectives || []) { if (o.securedTurn == null) continue; const { lv } = require('./terrain').controlLevels(o, g.units, g.scenario); if (lv[1 - o.securedTurn] > lv[o.securedTurn]) { const own = o.securedTurn; o.securedTurn = null; g.updateObjectives(); await g.notify(`El objetivo ${o.id ?? ''} deja de estar saboteado: el rival lo controla.`, own); } } };   // «until your opponent controls it at the start or end of any turn»
  game.on('startOfTurn', async g => { await turnCheck(g); }); game.on('endOfTurn', async g => { await turnCheck(g); });
  const trapMove = async (g, u, type) => { if (!u || u.location !== 'battlefield' || !U.alive(u).length) return; const T0 = require('./terrain');   // trampas en objetivos (A Deadly Prize, Mortis Snares): un enemigo acaba un movimiento a su alcance
    for (const o of g.scenario.objectives || []) { if (!o.traps || !o.traps.length) continue;
      for (const tr of o.traps.slice()) { if (tr.needCtl && o.controller !== tr.owner) { o.traps.splice(o.traps.indexOf(tr), 1); continue; } if (u.owner === tr.owner) continue; if (tr.types && !tr.types.includes(type === 'fall back' ? 'fallback' : type)) continue;
        if (!U.alive(u).some(m => T0.inRange(m, o, g.scenario))) continue; const r = g.dice.d6(); const n = g.dice.expr(tr.mw);
        await g.notify(`${tr.name}: ${u.name} acaba un movimiento a alcance del objetivo; D6 = ${r} → ${r >= 2 ? n + ' heridas mortales' : 'sin efecto'}.`, tr.owner);
        if (r >= 2 && n) { await require('./attack').mortalWoundsA(g.ctx(), u, n); await g.flushDestroyed(); } if (tr.once) o.traps.splice(o.traps.indexOf(tr), 1); } } };
  game.on('unitMoved', trapMove); game.on('chargeMoveEnded', async (g, u) => trapMove(g, u, 'charge'));
  game.on('afterShooting', async (g, u) => { if (!u || !u.flags || !(u.flags.pinningFire || u.flags.onslaughtFire)) return; const p0 = u.owner; const hits = [...(u.flags.hitUnits || [])].filter(e => e.owner !== p0 && U.alive(e).length);
    if (u.flags.pinningFire) { const c = hits.filter(e => ['CHARACTER', 'MONSTER', 'VEHICLE'].some(k => U.unitHas(e, k))); if (c.length) { const pk = c.length === 1 ? c[0] : await g.ask('selectEnemyUnit', p0, { units: c, reason: 'Pinning Fire: unidad enemiga a inmovilizar', optional: false }, () => c[0]); const e = c.includes(pk) ? pk : c[0];
        const eff = { ctx: null, stratagem: 'Pinning Fire (pinned)', player: p0, target: e, round: g.round, turn: g.turn, phase: g.phase, ops: [], duration: 'nextShoot', undo: [] }; e.flags.moveBonus = (e.flags.moveBonus || 0) - 2; e.flags.chargeMod = (e.flags.chargeMod || 0) - 2; eff.undo.push(() => { e.flags.moveBonus += 2; e.flags.chargeMod += 2; }); (g.activeEffects ||= []).push(eff);
        await g.notify(`Pinning Fire: ${e.name} queda inmovilizada (−2" de Move y −2 a las cargas) hasta el inicio de tu próxima fase de Disparo.`, p0); } }
    if (u.flags.onslaughtFire) { const dead = hits.filter(e => e.models.some(m => m.destroyed && m.killedByAtk && m.killedByAtk.attackerUnit === u)); if (dead.length) { const pk = dead.length === 1 ? dead[0] : await g.ask('selectEnemyUnit', p0, { units: dead, reason: 'Onslaught Of Fire: unidad que hace un test de Battle-shock', optional: false }, () => dead[0]); const e = dead.includes(pk) ? pk : dead[0];
        const roll = g.dice.twoD6(); const ok = U.alive(e).map(m => m.prof.Ld).filter(l => l != null).some(l => roll >= l); if (!ok) { e.battleShocked = true; await g.trigger('battleShockFailed', e); } await g.notify(`Onslaught Of Fire: ${e.name} hace un test de Battle-shock ${roll} → ${ok ? 'superado' : 'fallado'}.`, p0); } } });   // Pinning Fire / Onslaught Of Fire: efectos tras disparar
  game.on('battleShockFailed', async (g, u) => { if (u && g.offerStratagemWindow) await g.offerStratagemWindow('battleshock.failed', 1 - u.owner, { unit: u, mover: u }); });   // «just after an enemy unit fails a Battle-shock test» (Pterrorshades)
  game.players.forEach((pl, p) => {
    // ORKS — Waaagh! «War Cry (Once per battle, per army): At the start of the Command phase, you can use this ability. If you do, friendly ORKS units with the Waaagh! ability are riled up until the end of the next turn.»
    if (allHave(game, p, 'ORKS')) {
      let used = false;
      game.on('startOfBattle', async () => { for (const u of game.units.filter(x => x.owner === p && factionAb(x, 'Waaagh!'))) u.flags.advReroll = true; });   // "Friendly ORKS units with this ability can: Re-roll advance rolls.
      game.on('startOfCommand', async (g, who) => {
        if (used) return; const mine = game.units.filter(u => u.owner === p && u.location === 'battlefield' && U.alive(u).length && factionAb(u, 'Waaagh!'));
        if (!mine.length) return;
        if (!(await game.ask('warCry', p, { units: mine }, () => false))) return; used = true;
        for (const u of mine) addState(game, u, p, 'riledUp', 'endNextTurn', 'Waaagh! – War Cry');
        await game.notify('WAAAGH! – War Cry: tus unidades ORKS con Waaagh! están riled up hasta el final del siguiente turno.', p);
      });
    }

    // DEATH GUARD — Nurgle’s Gift (Aura): «while an enemy unit is within Contagion Range of one or more DEATH GUARD models from your army, it is Afflicted.»
    // Contagion Range: 1.ª ronda 3", 2.ª 6", desde la 3.ª 9"; nunca más de 12" tras modificadores. Afflicted: -1 a la Resistencia + efecto de la Plaga elegida (Declare Battle Formations → aquí, inicio de batalla).
    if (allHave(game, p, 'DEATH GUARD')) {
      const st = { plague: null, applied: new Map(), extra: [] };
      const range = () => (game.baSlowDecay && game.baSlowDecay[p]) ? (game.round <= 1 ? 1 : game.round === 2 ? 3 : 6) : Math.min(12, game.round <= 1 ? 3 : game.round === 2 ? 6 : 9);   // BA Slow Decay: 1"/3"/6"
      const G = require('./geom');
      st.armyBonus = 0; const rangeFor = s => Math.min(12, range() + (st.armyBonus || 0) + ((game._baSevenBonus && game._baSevenBonus[p]) || 0) + ((s.unit && s.unit.flags && s.unit.flags.contagionBonus) || 0));
      (game.contagionFns ||= {})[p] = rangeFor;   // para reglas BA (Inescapable Corruption)
      const undoAffl = u => { const a = st.applied.get(u); if (a) { a.undo.forEach(f => f()); st.applied.delete(u); u._affl = false; } };
      const PL = ['Skullsquirm Blight', 'Rattlejoint Ague', 'Scabrous Soulrot'];
      const doAffl = (u, base = true, all = false) => {
        const undo = [], ms = u.models.filter(m => m.wounds > 0 || true);
        const set = (m, k, v) => { const old = m.prof[k]; m.prof[k] = v; undo.push(() => { m.prof[k] = old; }); };
        for (const m of ms) if (base && m.prof.T != null) set(m, 'T', m.prof.T - 1);
        const has = n => all || st.plague === n || (st.bonus && st.bonus.has(n)) || (st.hostSrc || []).some(h => h.plague === n && U.alive(h.src).length && h.src.location === 'battlefield' && U.alive(h.src).some(s => U.alive(u).some(t => G.hdist(s, t) <= rangeFor(s) + 1e-9)));
        if (has('Rattlejoint Ague')) for (const m of ms) if (m.prof.Sv != null) set(m, 'Sv', m.prof.Sv + 1);
        if (has('Scabrous Soulrot')) for (const m of ms) { if (m.prof.M != null) set(m, 'M', Math.max(0, m.prof.M - 1)); if (m.prof.Ld != null) set(m, 'Ld', m.prof.Ld + 1); if (m.prof.OC != null && m.prof.OC > 1) set(m, 'OC', m.prof.OC - 1); }
        if (has('Skullsquirm Blight')) {
          const had = u.flags.attackersGiveCover; u.flags.attackersGiveCover = true; undo.push(() => { if (!had) delete u.flags.attackersGiveCover; });
          const eff = { ops: [{ k: 'atk.mod', scope: 'melee', stat: 'to hit', n: -1 }], target: u, player: p, stratagem: 'Skullsquirm Blight', undo: [], duration: 'battle', turn: game.turn }; game.activeEffects = game.activeEffects || []; game.activeEffects.push(eff); undo.push(() => { eff.ended = true; });
        }
        st.applied.set(u, { undo, base, all }); u._affl = base;
      };
      const refresh = () => {
        const src = game.units.filter(x => x.owner === p && x.location === 'battlefield').flatMap(x => U.alive(x).filter(m => U.unitKeywords(x).has('DEATH GUARD') || x.flags.nurglesGift));
        for (const u of game.units) { if (u.owner === p) continue;
          const onf = u.location === 'battlefield' && U.alive(u).length > 0, all = onf && !!u.flags.allPlagues; const wantBase = onf && (!!u.flags.afflictedForced || U.alive(u).some(t => src.some(s => G.hdist(s, t) <= rangeFor(s) + 1e-9)) || st.extra.some(x => x.pred ? x.pred(u) : x.unit && x.unit.location === 'battlefield' && U.alive(x.unit).some(s => U.alive(u).some(t => G.hdist(s, t) <= x.range + 1e-9))));
          const want = wantBase || all, cur = st.applied.get(u); if (cur && (cur.base !== wantBase || cur.all !== all)) undoAffl(u); const has = st.applied.has(u); if (want && !has) doAffl(u, wantBase, all); else if (!want && has) undoAffl(u); }
      };
      st.bonus = new Set(); st.rebuild = () => { for (const u of [...st.applied.keys()]) undoAffl(u); refresh(); }; st.refresh = refresh; st.range = range; game.players[p].nurgle = st;
      game.on('startOfBattle', async () => { st.plague = await game.ask('selectPlague', p, { options: ['Skullsquirm Blight', 'Rattlejoint Ague', 'Scabrous Soulrot'] }, () => 'Skullsquirm Blight'); await game.notify('Nurgle’s Gift: Plaga elegida ' + st.plague + '. Las unidades enemigas Afflicted tienen -1 a la Resistencia y sufren su efecto.', p); refresh(); });
      for (const ev of ['startOfRound', 'startOfTurn', 'startOfCommand', 'startOfMovement', 'unitMoved', 'startOfShooting', 'startOfCharge', 'startOfFight', 'modelDestroyed', 'unitDestroyed', 'attacksResolved']) game.on(ev, async () => { if (st.plague) refresh(); });
    }

    // NECRONS — Reanimation Protocols: «at the end of your Command phase, each friendly unit with this ability that is on the battlefield activates its Reanimation Protocols: When a unit’s Reanimation Protocols activate, that unit heals D3 wounds.»
    if (allHave(game, p, 'NECRONS')) {
      game.on('endOfCommand', async (g, who) => { if (who !== p) return;
        for (const u of game.units.filter(x => x.owner === p && x.location === 'battlefield' && U.alive(x).length && factionAb(x, 'Reanimation Protocols'))) await reanimate(game, u, p); });
    }

    // T’AU EMPIRE — For the Greater Good: Observer / Spotted / Guided (texto en armyrules/army_rules_11e.json)
    if (allHave(game, p, 'TAU EMPIRE')) {
      game.on('startOfShooting', async (g, who) => { if (who !== p || game.players[p].voidCombat) return;   // Void Combat Discipline (Boarding): sin For the Greater Good
        const T = require('./terrain'), env = game.env();
        const cands = game.units.filter(u => u.owner === p && u.location === 'battlefield' && U.alive(u).length && !u.battleShocked && !U.unitKeywords(u).has('FORTIFICATION') && factionAb(u, 'For the Greater Good'));
        if (!cands.length) return;
        const obs = (await game.ask('selectObservers', p, { options: cands }, () => [])) || []; if (!obs.length) return; obs.forEach(o => { o.flags.observer = true; });
        const spotted = [];
        for (const o of obs) {
          const vis = game.units.filter(e => e.owner !== p && e.location === 'battlefield' && U.alive(e).length && !e._spotted && U.alive(e).some(t => U.alive(o).some(m => T.visible(m, t, env))));
          if (!vis.length) continue;
          const t = await game.ask('selectSpotted', p, { observer: o, options: vis }, () => vis[0]); if (!t) continue;
          t._spotted = { by: o, markerlight: U.unitKeywords(o).has('MARKERLIGHT') }; spotted.push(t);
          await game.notify(`${o.name} (Observer) marca a ${t.name} como Spotted hasta el final de la fase.`, p);
        }
        if (!spotted.length) return;
        for (const u of game.units.filter(x => x.owner === p && x.location === 'battlefield' && U.alive(x).length && factionAb(x, 'For the Greater Good') && !obs.includes(x))) {
          u.flags.guided = true;
          const eff = { ops: [{ k: 'atk.mod', scope: 'all', stat: 'bs', n: 1, cond: { spotted: true } }], target: u, player: p, stratagem: 'For the Greater Good (Guided)', undo: [() => { delete u.flags.guided; }], duration: 'phase', turn: game.turn };
          game.activeEffects = game.activeEffects || []; game.activeEffects.push(eff);
        }
      });
      game.on('endOfShooting', async () => { for (const u of game.units) { delete u._spotted; if (u.flags.guided) delete u.flags.guided; if (u.flags.observer) delete u.flags.observer; } });
    }

    // LEAGUES OF VOTANN — Prioritised Efficiency (Hostile Acquisition / Fortify Takeover según los YP) + Yield Points
    if (allHave(game, p, 'LEAGUES OF VOTANN')) {
      game.players[p].res = game.players[p].res || {}; game.players[p].res.YP = game.players[p].res.YP || 0;
      const st = { get yp() { return game.players[p].res.YP; }, set yp(v) { game.players[p].res.YP = v; }, mode: null, effs: [] }; game.players[p].votann = st;
      const T = require('./terrain');
      const setMode = async mode => {
        for (const e of st.effs) { e.undo.slice().reverse().forEach(f => f()); e.ended = true; } st.effs = []; st.mode = mode;
        for (const u of game.units.filter(x => x.owner === p && U.alive(x).length && U.unitKeywords(x).has('LEAGUES OF VOTANN'))) {
          const ops = mode === 'Hostile Acquisition'
            ? [{ k: 'atk.mod', scope: 'all', stat: 'to hit', n: 1, cond: { obj: true } }, { k: 'unit.rrCharge' }, { k: 'unit.advReroll' }]
            : [{ k: 'atk.mod', scope: 'all', stat: 'to hit', n: 1, self: { objCtl: true } }].concat(U.unitKeywords(u).has('VEHICLE') ? [] : [{ k: 'def.mod', stat: 'to wound', n: -1, cond: 'S>T' }]);
          const eff = { ops, target: u, player: p, stratagem: mode, undo: [], duration: 'nextCommand', turn: game.turn }; game.activeEffects = game.activeEffects || []; game.activeEffects.push(eff); E.applyOps(game, eff); st.effs.push(eff);
        }
        await game.notify(`Prioritised Efficiency: tus unidades LEAGUES OF VOTANN tienen ${mode} (YP: ${st.yp}).`, p);
      };
      st.setMode = setMode;
      game.on('startOfBattle', async () => { await setMode('Hostile Acquisition'); });
      game.on('endOfCommand', async (g, who) => {
        // YP al final de la fase de Mando de cada jugador
        if (game.updateObjectives) game.updateObjectives();
        const obs = game.scenario.objectives || [], inZone = o => game.unitWithin([{ x: o.x, y: o.y, r: 0 }], game.areaPred('zone', p)), mine = obs.filter(o => o.controller === p), theirs = obs.filter(o => o.controller !== p && o.controller != null), out = mine.filter(o => !inZone(o));
        let g1 = 0; if (mine.some(inZone)) { g1++; if (game.round >= 2) { if (out.length >= 1) g1++; if (out.length >= 2) g1++; if (mine.length > theirs.length) g1++; } }
        else if (game.round >= 2) { if (out.length >= 1) g1++; if (out.length >= 2) g1++; if (mine.length > theirs.length) g1++; }
        if (g1) { st.yp += g1; await game.notify(`Yield Points: ganas ${g1} YP (total ${st.yp}).`, p); }
        if (who === p) { if (game.players[p].mercenaryHook) await game.players[p].mercenaryHook(); else await setMode(st.yp >= 7 ? 'Fortify Takeover' : 'Hostile Acquisition'); }
      });
    }

    // DRUKHARI — Power from Pain: «1 Pain token at the start of your Command phase. 1 Pain token each time an enemy unit is destroyed. 1 Pain token each time an enemy unit fails a Battle-shock test.»
    if (allHave(game, p, 'DRUKHARI')) {
      const gain = async why => { const pl = game.players[p]; pl.res = pl.res || {}; pl.res.PAIN = (pl.res.PAIN || 0) + 1; await game.notify(`Power from Pain: ganas 1 Pain token (${why}); reserva: ${pl.res.PAIN}.`, p); };
      game.on('startOfBattle', async () => { const pl = game.players[p]; pl.res = pl.res || {}; pl.res.PAIN = (pl.res.PAIN || 0) + 2; await game.notify(`Power from Pain: empiezas la batalla con 2 Pain tokens (reserva: ${pl.res.PAIN}).`, p); });   // v1.7: 2 Pain tokens al inicio de la batalla
      game.on('startOfCommand', async (g, who) => { if (who === p) await gain('inicio de tu fase de Mando'); });
      game.on('unitDestroyed', async (g, dead) => { if (dead.owner !== p) await gain('unidad enemiga destruida'); });
      game.on('battleShockFailed', async (g, u) => { if (u.owner !== p) { if (game._painCap) { if (game._painCap.n <= 0) return; game._painCap.n--; } await gain('unidad enemiga falla un test de Battle-shock'); } });
      const hasAb = (u, n) => (u.components ? u.components.map(c => c.unit.sheet) : [u.sheet]).some(s => ((s && s.rules && s.rules.abilities) || []).some(a => a.name.toLowerCase() === n));
      // Talos — Torture Device: «Each time this unit destroys an enemy unit, you gain 1 additional Pain token.»
      game.on('unitDestroyed', async (g, dead) => { const k = g.curAttacker; if (dead.owner === p || !k || k.owner !== p || !hasAb(k, 'torture device')) return; await gain(`Torture Device de ${k.name}`); });
      // Haemonculus — Pain Adept: «In your Command phase, if one or more models from your army with this ability are on the battlefield, roll one D6: on a 4+, you gain 1 Pain token.»
      game.on('startOfCommand', async (g, who) => { if (who !== p) return; if (!game.units.some(u => u.owner === p && u.location === 'battlefield' && U.alive(u).length && hasAb(u, 'pain adept'))) return;
        const d = game.dice.d6(); await game.notify(`Pain Adept: tirada de D6 = ${d}${d >= 4 ? '.' : ' (no ganas Pain token).'}`, p); if (d >= 4) await gain('Pain Adept'); });
    }

    // DRUKHARI — Kabalite Cartel / Murderous Agenda: «At the start of the first battle round, select one of the Contracts below, then select one unit from your opponent’s army that matches the ‘Contract’ description… At the start of your Command phase, if your Contract unit is destroyed, that Contract is completed and you gain 3 Pain tokens.»
    if (allHave(game, p, 'DRUKHARI') && /kabalite cartel/i.test((game.players[p].detachments || [game.players[p].detachment || '']).join(' | '))) {
      const CONTRACTS = {
        'Trophy Hunters': { ok: u => U.unitKeywords(u).has('CHARACTER'), abil: 'PRECISION', cond: u => ({ unitIs: u }), done: u => !U.alive(u).length },
        'Sow Fear and Terror': { ok: u => { const k = U.unitKeywords(u); return (k.has('INFANTRY') || k.has('MOUNTED')) && !u.models.every(m => U.modelKw(m).includes('CHARACTER')); }, abil: 'SUSTAINED HITS 1', cond: () => ({ kw: ['INFANTRY', 'MOUNTED'] }), done: u => !U.alive(u).some(m => !U.modelKw(m).includes('CHARACTER')) },
        'Show of Strength': { ok: u => { const k = U.unitKeywords(u); return k.has('MONSTER') || k.has('VEHICLE'); }, abil: 'LETHAL HITS', cond: () => ({ kw: ['MONSTER', 'VEHICLE'] }), done: u => !U.alive(u).length },
      };
      const st = { name: null, unit: null, effs: [] }; game.players[p].contract = st;
      const clear = () => { for (const e of st.effs) { e.undo.slice().reverse().forEach(f => f()); e.ended = true; } st.effs = []; if (st.unit) delete st.unit._contract; };
      const adopt = async name => { const C = CONTRACTS[name]; if (!C) return false;   // elige la unidad Contract y aplica Murderous Agenda (también para Enemies Without Number)
        const opts = game.units.filter(u => u.owner !== p && u.location === 'battlefield' && U.alive(u).length && C.ok(u)); if (!opts.length) return false;
        const unit = await game.ask('selectContractUnit', p, { contract: name, options: opts }, () => opts[0]); if (!unit) return false;
        clear(); st.name = name; st.unit = unit; unit._contract = true;
        for (const u of game.units.filter(x => x.owner === p && U.alive(x).length && (U.unitKeywords(x).has('KABAL') || U.unitKeywords(x).has('BLADES FOR HIRE')))) {
          const eff = { ops: [{ k: 'atk.abil', scope: 'all', abil: C.abil, cond: C.cond(unit) }], target: u, player: p, stratagem: 'Murderous Agenda: ' + name, undo: [], duration: 'battle', turn: game.turn }; game.activeEffects = game.activeEffects || []; game.activeEffects.push(eff); st.effs.push(eff); }
        await game.notify(`Murderous Agenda: Contrato «${name}», unidad Contract: ${unit.name}.`, p); return true; };
      st.adopt = adopt; st.names = Object.keys(CONTRACTS);
      game.on('startOfRound', async () => { if (game.round !== 1 || st.name) return;
        const name = await game.ask('selectContract', p, { options: Object.keys(CONTRACTS) }, () => 'Trophy Hunters'); await adopt(name);
      });
      game.on('startOfCommand', async (g, who) => { if (who !== p || !st.unit) return;
        if (!CONTRACTS[st.name].done(st.unit)) return; const pl = game.players[p]; pl.res = pl.res || {}; pl.res.PAIN = (pl.res.PAIN || 0) + 3; const n = st.unit.name; clear(); st.unit = null; st.name = 'done';
        await game.notify(`Murderous Agenda: Contrato completado (${n}); ganas 3 Pain tokens (reserva: ${pl.res.PAIN}).`, p); await game.offerStratagemWindow('command.contractCompleted', p, { active: p }); });
    }

    // ADEPTA SORORITAS — Acts of Faith (Miracle dice). Texto (errata v1.2): «you gain 1 Miracle dice: At the start of each turn. Each time an ADEPTA SORORITAS unit from your army is destroyed. Each time you gain a Miracle dice, roll one D6… This value cannot be changed or re-rolled.»
    // «Before making a dice roll for a model or unit … with the Acts of Faith ability, if you have one or more dice in your Miracle dice pool, that unit can perform an Act of Faith… only a single dice can be substituted… Each unit can perform one Act of Faith per phase.»
    if (allHave(game, p, 'ADEPTA SORORITAS')) {
      const pl0 = game.players[p]; pl0.miracle = [];
      const gainM = async (why, dead) => { if (why === 'inicio de turno' && game.baMinorMiracles && game.baMinorMiracles[p] && game.active !== p) return;   // BA «Minor Miracles»: solo en tu turno
        let v = (why === 'inicio de turno' && game.units.some(f => f.owner === p && f.location === 'battlefield' && U.alive(f).length && f.flags.solemnProcession)) ? 6 : game.dice.d6();   // Solemn Procession: el dado del inicio de turno vale 6
        if (dead) { const G3 = require('./geom'); const lit = game.units.find(f => f.owner === p && f.location === 'battlefield' && U.alive(f).length && ((f.sheet && f.sheet.rules && f.sheet.rules.abilities) || []).some(x => /^litany of deeds$/i.test(x.name)) && (dead.models || []).some(dm => dm.x != null && U.alive(f).some(fm => G3.hdist(fm, dm) <= 12 + 1e-9)));
          if (lit && await game.ask('useUnitAbility', p, { unit: lit, ability: 'Litany Of Deeds', text: `Dado de milagro = ${v}: ¿repetir la tirada antes de añadirlo a la reserva?` }, () => v < 4)) { const v0 = v; v = game.dice.d6(); await game.notify(`Litany Of Deeds: repites el dado de milagro (${v0} → ${v}).`, p); } }
         if (dead && game.baBloodyRedemption && game.baBloodyRedemption[p] && /^(ARCO-FLAGELLANTS|REPENTIA SQUAD)$/.test([...U.unitKeywords(dead)].find(k => /^(ARCO-FLAGELLANTS|REPENTIA SQUAD)$/.test(k)) || '') && game.baBloodyRedemption[p].turn !== game.turn) { game.baBloodyRedemption[p].turn = game.turn; v = 6; await game.notify('Bloody Redemption: el dado de milagro vale 6 (sin tirar).', p); }   // BA
         if (game.baMinorMiracles && game.baMinorMiracles[p]) v = Math.min(6, v + 1);   // BA «Minor Miracles»: +1 al valor (máx. 6)
         pl0.miracle.push(v); await game.notify(`Acts of Faith: ganas 1 dado de milagro (${why}) con valor ${v}. Reserva: ${pl0.miracle.join(', ')}.`, p); };
      pl0.gainMiracle = gainM;
      game.on('startOfTurn', async () => { await gainM('inicio de turno'); });
      game.on('unitDestroyed', async (g, dead) => { if (dead.owner === p && U.unitKeywords(dead).has('ADEPTA SORORITAS')) await gainM('unidad ADEPTA SORORITAS destruida', dead); });
      const prev = game.actOfFaith;
      game.actOfFaith = async (kind, player, payload) => {
        const own = prev ? await prev(kind, player, payload) : null; if (own) return own;
        if (player !== p || !pl0.miracle.length || !['hit', 'wound', 'save', 'damage', 'advance', 'charge', 'battleshock'].includes(kind)) return null;
        const u = payload.unit; if (!u || u.owner !== p || !factionAb(u, 'Acts of Faith')) return null; const pf = game.pf(u); if (pf.aof) { const near = !pf.aofExtra && U.unitKeywords(u).has('ADEPTA SORORITAS') && ((game.players[p].detachments || [game.players[p].detachment || '']).some(dn => /army of faith/i.test(dn)) || game.units.some(f => f.owner === p && f.flags && f.flags.consecratedGround && f.location === 'battlefield' && U.alive(f).length && game.unitDist(u, f) <= 1 + 1e-9) || game.units.some(f => f.owner === p && f.flags && f.flags.ebonChaliceFn && U.alive(f).length && f.flags.ebonChaliceFn(u))); if (!near) return null; pf.aofExtra = true; }   // Consecrated Ground: un Acto de Fe adicional por fase
        const pick = await game.ask('actOfFaith', p, { kind, unit: u, pool: pl0.miracle.slice(), options: pl0.miracle.map((v, i) => i), groupSize: payload.rolls.length }, () => null);
        if (pick === null || pick === undefined || !pl0.miracle[pick]) return null;
        let v = pl0.miracle.splice(pick, 1)[0]; const out = payload.rolls.slice(); if (u.flags.stirringRhetoric && v !== 6) { await game.notify(`Stirring Rhetoric: el valor del dado de milagro (${v}) se cambia primero a 6.`, p); v = 6; } out[0] = v; pf.aof = true;
        await game.notify(`${u.name} realiza un Acto de Fe (${kind}): un dado se sustituye por el dado de milagro ${v}.`, p); await game.trigger('actOfFaithPerformed', u, kind, p); return out;
      };
    }

    // LEAGUES OF VOTANN — Persecution Prospect / Assailed From Every Angle / Guerrilla Adepts (texto: armyrules/detachment_sections_11e.json)
    if (allHave(game, p, 'LEAGUES OF VOTANN') && /persecution prospect/i.test((game.players[p].detachments || [game.players[p].detachment || '']).join(' | '))) {
      const marks = []; // efectos de pinned
      const release = () => { for (const t of game.units) { if (t._assailed && t._assailed.owner === p) { delete t._assailed; t._icf = (t._icf || []).filter(f => f !== icf); } } for (const e of marks.splice(0)) { e.undo.slice().reverse().forEach(f => f()); e.ended = true; } };
      game.on('startOfShooting', async (g, who) => { if (who === p) release(); });
      game.on('endOfPhase', async () => { release(); });   // Core Rules 11e: un efecto dado a una unidad sin duración indicada solo dura la fase en la que se dio (assailed no indica duración)
      // v1.7 (Assailed From Every Angle): solo las unidades HERNKYN tienen Guerrilla Adepts: cuando han disparado, eliges una unidad enemiga alcanzada por esos ataques → assailed;
      // las unidades LEAGUES OF VOTANN tienen [IGNORES COVER] en sus ataques a distancia contra una unidad assailed. (Ya no hay restricción de objetivo ni pinned.)
      const icf = u => u.owner === p && U.unitKeywords(u).has('LEAGUES OF VOTANN');   // [IGNORES COVER] de los LEAGUES OF VOTANN contra una unidad assailed (se consulta vía tgt._icf en combat.js)
      game.assailUnit = async (t, src) => { t._assailed = { owner: p }; if (!(t._icf || []).includes(icf)) (t._icf ||= []).push(icf); await game.notify(`${src}: ${t.name} queda assailed hasta el final de la fase (tus ataques a distancia LEAGUES OF VOTANN contra ella tienen [IGNORES COVER]).`, p); };
      game.on('afterShooting', async (g, u) => { if (u.owner !== p || !U.unitKeywords(u).has('HERNKYN') || !u.flags.hitUnits) return;
        const hit = [...u.flags.hitUnits].filter(t => t.owner !== p && t.location === 'battlefield' && U.alive(t).length); if (!hit.length) return;
        const c = hit.length === 1 ? hit[0] : await game.ask('selectGuerrillaTarget', p, { unit: u, options: hit }, () => hit[0]); const t = hit.includes(c) ? c : hit[0];
        t._assailed = { owner: p }; if (!(t._icf || []).includes(icf)) (t._icf ||= []).push(icf); await game.notify(`Guerrilla Adepts: ${t.name} queda assailed hasta el final de la fase (tus ataques a distancia LEAGUES OF VOTANN contra ella tienen [IGNORES COVER]).`, p); });
    }


    // DRUKHARI — Empowered (habilidades Pain). Texto exacto de cada ficha; el efecto se parsea de "While ... Empowered, ..."
    if (allHave(game, p, 'DRUKHARI')) {
      const painAbs = u => { const srcs = u.components ? u.components.map(c => c.unit.sheet) : [u.sheet]; const out = [];
        for (const s of srcs) for (const a of ((s && s.rules && s.rules.abilities) || [])) if (/spend \d+ Pain tokens? to Empower/i.test(a.text)) out.push(a); return out; };
      const timing = a => { const t = a.text, k = new Set();
        if (/to shoot or fight|to shoot\b/i.test(t)) k.add('shoot'); if (/to shoot or fight|to fight\b/i.test(t) && !/^At the start of the Fight/i.test(t)) k.add('fight');
        if (/start of your Charge phase/i.test(t)) k.add('startCharge'); if (/^In your Command phase, you can spend/i.test(t)) k.add('command'); if (/^At the start of the Fight phase, you can spend/i.test(t)) k.add('startFight'); if (/to Advance/i.test(t) && /Movement phase/i.test(t)) k.add('advance'); if (/before you make a Charge roll/i.test(t)) k.add('chargeRoll'); return k; };
      const norm = s => 'Until the end of the phase, ' + s.replace(/\[ /g, '[').replace(/\b(?:that|this) (?:unit|model)\b/gi, 'your unit').replace(/\bthe unit\b/gi, 'your unit');
      const clause = a => { const m = /While (?:(?:that|this) (?:unit|model) is )?Empowered,\s*(.+)$/is.exec(a.text); return m ? m[1] : null; };
      const BESP = {
        'Matchless Swiftness': async (u) => { const had = [u.flags.noAdvRoll, u.flags.advBonus]; u.flags.noAdvRoll = true; u.flags.advBonus = (u.flags.advBonus || 0) + 8; return () => { u.flags.noAdvRoll = had[0]; u.flags.advBonus = had[1]; }; },
        'Archon Of The Poisoned Tongue': async (u) => { const c = await game.ask('empowerChoice', p, { unit: u, options: ['SUSTAINED HITS 1', 'LETHAL HITS'] }, () => 'LETHAL HITS'); const abil = c === 'SUSTAINED HITS 1' ? 'SUSTAINED HITS 1' : 'LETHAL HITS'; return { ops: [{ k: 'atk.abil', scope: 'all', abil }] }; },
      };
      // Wracks — Experimental Enhancements (texto Wahapedia 11e; la ficha local tiene el texto corrupto)
      BESP['Experimental Enhancements'] = async (u) => { const c = await game.ask('empowerChoice', p, { unit: u, options: ['Attacks 3', 'Attacks 4 + HAZARDOUS'] }, () => 'Attacks 4 + HAZARDOUS');
        const ops = c === 'Attacks 3' ? [{ k: 'wep.setA', scope: 'melee', nonChar: true, n: 3 }] : [{ k: 'wep.setA', scope: 'melee', nonChar: true, n: 4 }, { k: 'atk.abil', scope: 'melee', abil: 'HAZARDOUS', nonChar: true }]; return { ops }; };
      // Cronos — Pain Parasite
      BESP['Pain Parasite'] = async (u) => { u.flags.painParasite = true; u.flags._ppKills = 0; return () => { delete u.flags.painParasite; }; };
      game.on('modelDestroyed', async (g, m) => { const k = g.curAttacker; if (k && k.owner === p && k.flags.painParasite && m.unit && m.unit.owner !== p) k.flags._ppKills = (k.flags._ppKills || 0) + 1; });
      const parasite = async u => { if (!u.flags.painParasite || u.owner !== p || !(u.flags._ppKills > 0)) { if (u) u.flags._ppKills = 0; return; } u.flags._ppKills = 0;
        const alive = U.alive(u), allFull = alive.every(m => m.wounds >= m.prof.W), below = alive.length < u.startingStrength;
        if (allFull && below) { const dead = u.models.find(m => m.destroyed); const pos = dead && E.returnSlot(game, u, dead); if (pos) { dead.x = pos.x; dead.y = pos.y; dead.destroyed = false; dead.wounds = Math.min(3, dead.prof.W); dead.onBattlefield = true; dead.pendingRemoval = false; await game.notify(`Pain Parasite: vuelve 1 modelo a ${u.name} con ${dead.wounds} heridas.`, p); } }
        else { const hurt = alive.filter(m => m.wounds < m.prof.W).sort((a, b) => (b.prof.W - b.wounds) - (a.prof.W - a.wounds))[0]; if (hurt) { const n = Math.min(3, hurt.prof.W - hurt.wounds); hurt.wounds += n; await game.notify(`Pain Parasite: un modelo de ${u.name} recupera ${n} heridas.`, p); } } };
      game.on('afterShooting', async (g, u) => { await parasite(u); }); game.on('afterFight', async (g, u) => { await parasite(u); });
      // Wracks — Torturer’s Craft: «after this unit has shot or fought, select one enemy unit (excluding VEHICLES) hit by one or more of those attacks. That unit must take a Battle-shock test.»
      const torturer = async u => { if (u.owner !== p || !(u.components ? u.components.map(c => c.unit.sheet) : [u.sheet]).some(s => ((s && s.rules.abilities) || []).some(a => /^torturer.s craft$/i.test(a.name)))) return;
        const hit = [...(u.flags.hitUnits || [])].filter(t => t.owner !== p && U.alive(t).length && !U.unitKeywords(t).has('VEHICLE')); if (!hit.length) return;
        const t = hit.length === 1 ? hit[0] : await game.ask('selectPainTarget', p, { options: hit, ability: 'Torturer’s Craft' }, () => hit[0]); const tg = hit.includes(t) ? t : hit[0];
        const eff = { ops: [{ k: 'sel.battleshock', mod: 0 }], target: u, selected: tg, ctx: { enemy: tg }, player: p, stratagem: 'Torturer’s Craft', undo: [], duration: 'phase', turn: game.turn }; game.activeEffects = game.activeEffects || []; game.activeEffects.push(eff);
        await game.notify(`Torturer’s Craft: ${tg.name} debe hacer un test de Battle-shock.`, p); await E.applyAsync(game, eff); };
      game.on('afterShooting', async (g, u) => { if (u.flags.hitUnits) await torturer(u); }); game.on('afterFight', async (g, u) => { if (u.flags.hitUnits) await torturer(u); });
      // Cronos — Pain Engine (Aura): «Each time you spend 1 Pain token to Empower a friendly unit within 9" of this unit, roll one D6, adding 1 ... on a 5+, you gain 1 Pain token.»
      game._painEngine = async (u) => { for (const c of game.units.filter(x => x.owner === p && x.location === 'battlefield' && U.alive(x).length && ((x.sheet && x.sheet.rules.abilities) || []).some(a => /^pain engine/i.test(a.name)) && game.unitDist(x, u) <= 9 + 1e-9)) {
          const noVortex = U.alive(c).some(m => !/spirit vortex/i.test(String(m.equipped || (m.weapons || []).map(w => w.name).join(',')))); const d = game.dice.d6(), t = d + (noVortex ? 1 : 0);
          await game.notify(`Pain Engine de ${c.name}: D6 = ${d}${noVortex ? ' +1' : ''} = ${t}${t >= 5 ? ' → ganas 1 Pain token.' : '.'}`, p); if (t >= 5) { const pl = game.players[p]; pl.res = pl.res || {}; pl.res.PAIN = (pl.res.PAIN || 0) + 1; await game.notify(`Pain Engine: ganas 1 Pain token (reserva: ${pl.res.PAIN}).`, p); } } };
      // Talos — Mindless Killing Machines: «each time a model in this unit is destroyed by a melee attack, if that model has not fought this phase, roll one D6. On a 2+, do not remove it from play...»
      BESP['Mindless Killing Machines'] = async () => ({ ops: [{ k: 'fightOnDeath', roll: 2 }] });
      // Scourges with Shardcarbines — Swooping Descent: «In your Movement phase, you can spend 1 Pain token to Empower this unit. While Empowered, each time a model in this unit is set up on the battlefield using the [Deep Strike] ability, it can be set up anywhere on the battlefield that is more than 6" horizontally away from all enemy units. When doing so, if this unit is set up within 8" of one or more enemy units, until the end of the turn, it is not eligible to declare a charge.»
      game.on('beforeIngress', async (g, u, who, opts) => { if (who !== p || u.owner !== p || game.phase !== 'movement') return;
        if (!(u.components ? u.components.map(c => c.unit.sheet) : [u.sheet]).some(s => ((s && s.rules.abilities) || []).some(a => /^swooping descent$/i.test(a.name)))) return;
        if (!U.alive(u).every(m => U.modelKw(m).includes('DEEP STRIKE') || (m.mods && m.mods.deepStrike)) && !(u.sheet && (u.sheet.rules.core || []).some(c => /^deep strike/i.test(c)))) return; const pl = game.players[p]; pl.res = pl.res || {}; if ((pl.res.PAIN || 0) < 1) return;
        if (!(await game.ask('empower', p, { unit: u, abilities: ['Swooping Descent'], cost: 1, pool: pl.res.PAIN }, () => false))) return;
        pl.res.PAIN -= 1; u.flags.empoweredKey = game.turn + ':' + game.phase; if (game._painEngine) await game._painEngine(u); await game.trigger('unitEmpowered', u); opts.awayDist = 6; opts.noChargeIfWithin = 8; await game.notify(`Swooping Descent: ${u.name} puede aparecer a más de 6" de todos los enemigos (1 Pain token; quedan ${pl.res.PAIN}).`, p); });
      // Raider — Splinter Racks: «While Empowered, if one or more units are embarked within this model, each time this model makes an attack with a ranged weapon that has the [ANTI] ability, you can re-roll the Hit roll.»
      BESP['Splinter Racks'] = async () => ({ ops: [{ k: 'atk.rr', what: 'hit', v: 'all', scope: 'ranged', cond: { wAbil: 'ANTI', embarkedSelf: true } }] });
      // Venom — Rapid Deployment: «While Empowered, units can disembark from this model after it has Advanced. Units that do so count as having made a Normal move that phase, and cannot declare a charge in the same turn...»
      BESP['Rapid Deployment'] = async (u) => { const l = (u.flags.disembarkAs ||= []); const e = { mode: 'shock', kw: null, after: 'advance', forced: true }; l.push(e); return () => { const k = l.indexOf(e); if (k >= 0) l.splice(k, 1); }; };
      // Haemonculus — Fleshcraft: «you can return up to D3+1 destroyed Bodyguard models to that unit.»
      BESP['Fleshcraft'] = async (u) => { const n = game.dice.expr('D3') + 1; const body = (u.components ? u.components.filter(c => c.role === 'bodyguard').flatMap(c => c.models) : u.models).filter(m => m.destroyed); let back = 0;
        for (const m of body) { if (back >= n) break; const pos = E.returnSlot(game, u, m); if (!pos) break; m.x = pos.x; m.y = pos.y; m.destroyed = false; m.wounds = m.prof.W; m.onBattlefield = true; m.pendingRemoval = false; back++; }
        await game.notify(`Fleshcraft de ${u.name}: devuelves ${back} modelos de Bodyguard (hasta D3+1 = ${n}).`, p); return () => {}; };
      for (const [nm, ex] of [['Agonising Suppression', null], ['Nowhere To Run', ['MONSTER', 'VEHICLE']], ['Nowhere To Hide', null]]) BESP[nm] = async (u, a) => { u.flags.postPain = { name: nm, text: a.text, ex }; return () => { delete u.flags.postPain; }; };
      game.on('afterShooting', async (g, u) => { const pp = u.flags.postPain; if (!pp || u.owner !== p) return; delete u.flags.postPain;
        const hit = [...(u.flags.hitUnits || [])].filter(t => t.owner !== p && U.alive(t).length && !(pp.ex && pp.ex.some(k => U.unitKeywords(t).has(k)))); if (!hit.length) return;
        const m = /those attacks[.;]\s*(.+)$/is.exec(pp.text); if (!m) return; const txt = m[1].charAt(0).toUpperCase() + m[1].slice(1);
        const t = hit.length === 1 ? hit[0] : (await game.ask('selectPainTarget', p, { options: hit, ability: pp.name }, () => hit[0])); const tg = hit.includes(t) ? t : hit[0];
        const pr = E.parseEffect(txt); if (!pr.ops.length || pr.unparsed.length) return;
        const eff = { ops: pr.ops.map(o => ({ ...o })), target: u, selected: tg, ctx: { enemy: tg }, player: p, stratagem: 'Pain – ' + pp.name, undo: [], duration: pr.duration, turn: game.turn }; game.activeEffects = game.activeEffects || []; game.activeEffects.push(eff);
        await E.applyAsync(game, eff); await game.notify(`${pp.name}: ${tg.name} queda afectada (${txt.split('.')[0]}).`, p); });
      const effOf = a => { if (BESP[a.name]) return [{ k: 'besp', name: a.name }]; const c = clause(a); if (!c) return null; const r = E.parseEffect(norm(c.replace(/\s+(?:nn|Mi)\b.*$/s, ''))); return r.ops.length && !r.unparsed.length ? r.ops : null; };
      const pk = () => game.turn + ':' + game.phase;
      const empowerAt = async (u, kind) => {
        if (u.owner !== p || u.location !== 'battlefield') return; const abs = painAbs(u).filter(a => timing(a).has(kind) && effOf(a)); if (!abs.length) return;
        const pl = game.players[p]; pl.res = pl.res || {}; const already = u.flags.empoweredKey === pk();
        if (!already) { const cost = Math.min(...abs.map(a => +/spend (\d+)/i.exec(a.text)[1])); if ((pl.res.PAIN || 0) < cost) return;
          if (!(await game.ask('empower', p, { unit: u, abilities: abs.map(a => a.name), cost, pool: pl.res.PAIN }, () => false))) return; pl.res.PAIN -= cost; u.flags.empoweredKey = pk(); if (game._painEngine) await game._painEngine(u); await game.trigger('unitEmpowered', u);
          await game.notify(`${u.name} queda Empowered (${abs.map(a => a.name).join(', ')}); gastas ${cost} Pain token (quedan ${pl.res.PAIN}).`, p); }
        for (const a of abs) { const key = pk() + ':' + a.name; u.flags.empAppl = u.flags.empAppl || {}; if (u.flags.empAppl[key]) continue; u.flags.empAppl[key] = true;
          const eff = { ops: effOf(a).map(o => ({ ...o })), target: u, player: p, stratagem: 'Pain – ' + a.name, undo: [], duration: 'phase', turn: game.turn };
          if (BESP[a.name]) { const r0 = await BESP[a.name](u, a); if (typeof r0 === 'function') { eff.ops = []; eff.undo.push(r0); } else eff.ops = r0.ops; }
          game.activeEffects = game.activeEffects || []; game.activeEffects.push(eff); E.applyOps(game, eff); }
      };
      game.on('unitSelectedToShoot', async (g, u, who) => { if (who === p) await empowerAt(u, 'shoot'); });
      game.on('unitSelectedToFight', async (g, u, who) => { if (who === p) await empowerAt(u, 'fight'); });
      game.on('unitAdvancing', async (g, u, who) => { if (who === p) await empowerAt(u, 'advance'); });
      game.on('beforeChargeRoll', async (g, u, who) => { if (who === p) await empowerAt(u, 'chargeRoll'); });
      game.on('startOfCommand', async (g, who) => { if (who !== p) return; for (const u of game.units.filter(x => x.owner === p)) await empowerAt(u, 'command'); });
      // Mandrakes — Fade Away: «At the end of your opponent's Fight phase, if this unit is not within Engagement Range of one or more enemy units, you can spend 1 Pain token to Empower this unit. Each time you do, remove this unit from the battlefield and place it into Strategic Reserves.»
      game.on('endOfFight', async (g, who) => { if (who === p) return; const pl = game.players[p]; pl.res = pl.res || {};
        for (const u of game.units.filter(x => x.owner === p && x.location === 'battlefield' && U.alive(x).length && !x.embarkedIn && (x.components ? x.components.map(c => c.unit.sheet) : [x.sheet]).some(s => ((s && s.rules.abilities) || []).some(a => /^fade away$/i.test(a.name))))) {
          if (game.engagedWith(u).length || (pl.res.PAIN || 0) < 1) continue;
          if (!(await game.ask('empower', p, { unit: u, abilities: ['Fade Away'], cost: 1, pool: pl.res.PAIN }, () => false))) continue;
          pl.res.PAIN -= 1; if (game._painEngine) await game._painEngine(u); await game.trigger('unitEmpowered', u);
          u.location = 'reserves'; U.alive(u).forEach(m => { m.onBattlefield = false; }); await game.notify(`Fade Away: ${u.name} desaparece del campo y pasa a Strategic Reserves (1 Pain token; quedan ${pl.res.PAIN}).`, p); } });
      game.on('startOfFight', async () => { for (const u of game.units.filter(x => x.owner === p)) await empowerAt(u, 'startFight'); });
      game.on('startOfCharge', async (g, who) => { if (who !== p) return; for (const u of game.units.filter(x => x.owner === p)) await empowerAt(u, 'startCharge'); });
    }
    // CHAOS KNIGHTS — Harbingers of Dread (Wahapedia 11e, texto literal) + Paragons of Terror (Traitoris Lance)
    if (game.units.some(u => u.owner === p && [...U.unitKeywords(u)].some(k => nk(k) === nk('CHAOS KNIGHTS')))) {
      const G = require('./geom'), E = require('./effects'); const pl = game.players[p];
      const DREAD = ['Deathly Terror', 'Despair', 'Doom', 'Darkness', 'Dismay', 'Delirium', 'Dominion'], TABLE = { 1: 'Despair', 2: 'Doom', 3: 'Darkness', 4: 'Dismay', 5: 'Delirium', 6: 'Dominion' };
      const act = pl.dread = new Set(['Deathly Terror']);
      const hasH = u => u.location === 'battlefield' && U.alive(u).length && (((u.sheet && u.sheet.rules && u.sheet.rules.faction) || []).some(f => /^harbingers of dread$/i.test(String(f))));
      const mine = () => game.units.filter(u => u.owner === p && hasH(u));
      const rng = () => 9 + (act.has('Dominion') ? 3 : 0);
      const prevAB = game.auraBonus; game.auraBonus = u => (prevAB ? prevAB(u) : 0) + (u.owner === p && act.has('Dominion') && hasH(u) ? 3 : 0);   // «Add 3" to the range of this model's Aura abilities»: vale para todas las Aura de la unidad con Harbingers   // Dominion: +3" al alcance de las habilidades de Aura del modelo
      game.on('startOfRound', async (g, r) => { if (![1, 2, 4].includes(g.round)) return;   // v1.7: al inicio de las rondas 1.ª, 2.ª y 4.ª
        if (/^traitoris lance$/i.test(String(pl.detachment || '').trim())) { if (g.round === 1) { DREAD.forEach(d => act.add(d)); await g.notify('Paragons of Terror: todas las habilidades Dread quedan activas para tu ejército hasta el final de la batalla.', p); } return; }   // v1.7: en lugar de elegir Dread, todas activas al inicio de la 1.ª ronda
        const left = () => DREAD.filter(d => !act.has(d)); if (!left().length) return;
        const opts = left().concat(['(2D6 aleatorias)']);
        const c = await g.ask('chooseAbilityOption', p, { unit: null, ability: 'Harbingers of Dread: elige una habilidad Dread o tira 2D6 para dos al azar', options: opts }, () => opts[opts.length - 1]);
        if (c && c !== '(2D6 aleatorias)' && left().includes(c)) { act.add(c); await g.notify(`Harbingers of Dread: queda activa ${c} hasta el final de la batalla.`, p); }
        else { const rolls = [], free = () => Object.keys(TABLE).map(Number).filter(n => !act.has(TABLE[n]) && !rolls.includes(n));   // v1.7: 2D6 repitiendo los resultados duplicados (o ya activos): no se repite una habilidad Dread en la batalla
          for (let k = 0; k < 2 && free().length; k++) { let x = g.dice.d6(); while (!free().includes(x)) x = g.dice.d6(); rolls.push(x); }
          const got = []; for (const x of rolls) { const d = TABLE[x]; if (d && !act.has(d)) { act.add(d); got.push(d); } }
          await g.notify(`Harbingers of Dread: tiradas ${rolls.join(' y ')} → ${got.length ? got.join(' y ') + ' activa(s) hasta el final de la batalla' : 'sin efecto (duplicadas)'}.`, p); }
        if (g.round === 1 && /^traitoris lance$/i.test(String(pl.detachment || '').trim()) && left().length) {   // Paragons of Terror: una habilidad Dread adicional (no aleatoria)
          const o2 = left(); const c2 = await g.ask('chooseAbilityOption', p, { unit: null, ability: 'Paragons of Terror: elige una habilidad Dread adicional', options: o2 }, () => o2[0]); const d2 = o2.includes(c2) ? c2 : o2[0]; act.add(d2); await g.notify(`Paragons of Terror: queda activa ${d2} hasta el final de la batalla.`, p); } });
      // Deathly Terror / Despair (Aura): −1 Ld (−2 con Despair) a enemigas a ≤9" (12" con Dominion)
      const live = new Map();
      const refresh = g => { const want = new Map(); const n = 1;   // v1.7: Despair ya no empeora Ld; es una tirada de Battle-shock en la fase de Mando
        for (const e of g.units.filter(x => x.owner !== p && x.location === 'battlefield' && U.alive(x).length)) { let k = 0; for (const su of mine()) if (U.alive(su).some(sm => U.alive(e).some(em => G.hdist(sm, em) <= rng() + 1e-9))) k += n;
          for (const ob of g.scenario.objectives || []) if (ob.dreadMarker === p && ob.secured === p && ob.controller === p && U.alive(e).some(em => G.hdist({ x: ob.x, y: ob.y, r: 0 }, em) <= rng() + 1e-9)) k += n;   // Tyrant's Shadow: el marcador tiene Deathly Terror
          if (k) want.set(e, k); }
        for (const [e, cur] of live) if (want.get(e) !== cur.k) { cur.eff.undo.slice().reverse().forEach(f => f()); cur.eff.ended = true; live.delete(e); }
        for (const [e, k] of want) if (!live.has(e)) { const eff = { ctx: null, stratagem: 'Harbingers of Dread (Deathly Terror/Despair)', player: p, target: e, round: g.round, turn: g.turn, phase: g.phase, ops: [{ k: 'unit.stat', stat: 'Ld', n: +k }], duration: 'battle', undo: [], source: 'datasheet' }; (g.activeEffects ||= []).push(eff); E.applyOps(g, eff); live.set(e, { k, eff }); } };
      for (const ev of ['startOfBattle', 'startOfRound', 'startOfCommand', 'startOfPhase', 'endOfCommand', 'unitMoved', 'unitSetUp', 'modelDestroyed', 'unitDestroyed', 'endOfPhase', 'chargeMoveEnded']) game.on(ev, async g => { try { refresh(g); } catch (e) { /* sin estado */ } });
      // Doom: +1 a la tirada de herir contra objetivos en Battle-shock; Darkness: Stealth
      game.on('startOfBattle', async g => { const eff = { ctx: null, stratagem: 'Harbingers of Dread (Doom)', player: p, target: null, round: g.round, turn: g.turn, phase: g.phase, ops: [{ k: 'atk.mod', scope: 'all', stat: 'to wound', n: 1, cond: { fn: (gg, att, mm, tg) => act.has('Doom') && !!att && att.owner === p && hasH(att) && !!tg && tg.battleShocked } }], undo: [], duration: 'battle' };
        for (const u of g.units.filter(x => x.owner === p && ((x.sheet && x.sheet.rules && x.sheet.rules.faction) || []).some(f => /^harbingers of dread$/i.test(String(f))))) { const e2 = { ...eff, target: u, ops: eff.ops.map(o => ({ ...o })), undo: [] }; (g.activeEffects ||= []).push(e2); E.applyOps(g, e2); } });
      // Darkness (v1.7): en la fase de Disparo rival, cuando una unidad enemiga es seleccionada para disparar, tus unidades CHAOS KNIGHTS a más de 12" de ella tienen Stealth hasta que dispare
      game.on('unitSelectedToShoot', async (g, shooter) => { if (!act.has('Darkness') || shooter.owner === p || g.active === p) return; const effs = [];
        for (const u of g.units.filter(x => x.owner === p && x.location === 'battlefield' && U.alive(x).length && U.unitHas(x, 'CHAOS KNIGHTS') && g.unitDist(x, shooter) > 12 + 1e-9)) { const eff = { ctx: null, stratagem: 'Harbingers of Dread (Darkness)', player: p, target: u, round: g.round, turn: g.turn, phase: g.phase, ops: [{ k: 'unit.abil', abil: 'STEALTH' }], duration: 'phase', undo: [], source: 'datasheet' }; (g.activeEffects ||= []).push(eff); E.applyOps(g, eff); effs.push(eff); }
        if (effs.length) { let fin = false; g.on('afterShooting', async (g2, u2) => { if (fin || u2 !== shooter) return; fin = true; for (const e of effs) { e.undo.slice().reverse().forEach(f => f()); e.ended = true; } }); } });
      // Despair (v1.7): en tu fase de Mando, selecciona una unidad enemiga a ≤12" de una unidad CHARACTER amiga con la habilidad; hace un test de Battle-shock
      game.on('startOfCommand', async (g, who) => { if (who !== p || !act.has('Despair')) return;
        const chars = mine().filter(u => U.unitHas(u, 'CHARACTER')); if (!chars.length) return;
        const foes = g.units.filter(e => e.owner !== p && e.location === 'battlefield' && U.alive(e).length && chars.some(c => U.alive(c).some(cm => U.alive(e).some(em => G.hdist(cm, em) <= 12 + 1e-9)))); if (!foes.length) return;
        const c = await g.ask('selectEnemyUnit', p, { units: foes, reason: 'Despair (Harbingers of Dread)' }, () => foes[0]); const t = foes.includes(c) ? c : foes[0];
        const bs = U.battleShockRoll(t, g.dice); await g.notify(`Despair: ${t.name} hace un test de Battle-shock (${bs.roll}) → ${bs.success ? 'superado' : 'fallado'}.`, p); if (!bs.success) { t.battleShocked = true; await g.trigger('battleShockFailed', t); } });
      // Dismay: en el paso de Battle-shock del Mando rival, cada unidad enemiga bajo Starting Strength a ≤9" hace un test
      (game.bsExtraFns ||= []).push(actP => (actP === p || !act.has('Dismay')) ? [] : game.units.filter(u => u.owner === actP && u.location === 'battlefield' && U.alive(u).length && U.strengthState(u).belowStart && mine().some(su => U.alive(su).some(sm => U.alive(u).some(um => G.hdist(sm, um) <= rng() + 1e-9)))));
      // Delirium: unidad enemiga Below Half-strength a ≤9" que falla un test de Battle-shock sufre D3 heridas mortales
      game.on('battleShockFailed', async (g, u) => { if (!act.has('Delirium') || !u || u.owner === p || !U.alive(u).length || false) return; if (!mine().some(su => U.alive(su).some(sm => U.alive(u).some(um => G.hdist(sm, um) <= rng() + 1e-9)))) return;
        const n = Math.ceil(g.dice.d6() / 2); await g.notify(`Delirium: ${u.name} falla el test de Battle-shock y sufre ${n} heridas mortales.`, p); await require('./attack').mortalWoundsA(g.ctx(), u, n); await g.flushDestroyed(); });
    }
    // GENESTEALER CULTS — Cult Ambush (texto: armyrules/army_rules_11e.json)
    if (allHave(game, p, 'GENESTEALER CULTS')) {
      const G = require('./geom'), R = require('./roster');
      const COST = { 'ABERRANTS': { 5: 3, 10: 6 }, 'ACOLYTE HYBRIDS WITH AUTOPISTOLS': { 5: 2, 10: 3 }, 'ACOLYTE HYBRIDS WITH HAND FLAMERS': { 5: 2, 10: 3 }, 'HYBRID METAMORPHS': { 5: 2, 10: 3 }, 'ATALAN JACKALS': { 5: 2, 9: 5, 10: 5 }, 'NEOPHYTE HYBRIDS': { 10: 2, 20: 5 }, 'PURESTRAIN GENESTEALERS': { 5: 2, 10: 5 } };   // v1.7 (Resurgence Points, Update to Existing Errata)
      const pl = game.players[p]; pl.res = pl.res || {}; pl.ambushMarkers = [];
      const farFromEnemies = (x, y) => game.units.every(e => e.owner === p || e.location !== 'battlefield' || U.alive(e).every(m => G.hdist(m, { x, y, r: 0 }) > 8 + 1e-9));   // «more than 8" horizontally away from all enemy units»
      game.addAmbushUnit = async (pp, dead, label) => { if (pp !== p) return null; const body = (dead.components || []).find(c => c.role === 'bodyguard'), sheetName = String((body ? body.unit.sheet : dead.sheet).name || dead.name).toUpperCase(), ss = body ? body.models.length : dead.startingStrength;
        let pt = await game.ask('placeAmbushMarker', p, { radius: 9, reason: label }, () => null); if (pt && !farFromEnemies(pt.x, pt.y)) pt = null;
        if (!pt) { const B = game.scenario.board || { w: 60, h: 44 }; for (let x = 2; x < B.w && !pt; x += 3) for (let y = 2; y < B.h && !pt; y += 3) if (farFromEnemies(x, y)) pt = { x, y }; }
        if (!pt) await game.notify(`${label}: no hay sitio para el marcador de Cult Ambush; no se coloca marcador (la unidad se añade igualmente).`, p);
        const nu = R.makeUnit(R.loadDB(), sheetName, { owner: p, count: ss }); nu.location = 'reserves'; nu.flags.inAmbush = true; nu.models.forEach(m => { m.onBattlefield = false; }); game.units.push(nu); if (pt) pl.ambushMarkers.push({ x: pt.x, y: pt.y }); return { nu, pt }; };
      // v1.7 (Cult Ambush · Resurgence Points, Update to Existing Errata): se empieza con 6/10/14 Resurgence points (Incursion/Strike Force/Onslaught) y, cuando una unidad con esta habilidad es destruida, se pueden gastar los puntos de la tabla según su Starting Strength para añadir una unidad idéntica en Cult Ambush y colocar un marcador (a más de 8" horizontales de todo enemigo)
      game.on('startOfBattle', async () => { const sz = String(game.battleSize || (game.scenario && game.scenario.battleSize) || 'STRIKE FORCE').toUpperCase(); pl.res.RESURGENCE = ({ INCURSION: 6, 'STRIKE FORCE': 10, ONSLAUGHT: 14 }[sz] || 10) + (pl.resurgenceExtra || 0); await game.notify(`Cult Ambush: empiezas la batalla con ${pl.res.RESURGENCE} Resurgence points.`, p); });
      game.on('unitDestroyed', async (g, dead) => { if (dead.owner !== p || !factionAb(dead, 'Cult Ambush') && !(dead.components || []).some(c => c.role === 'bodyguard' && factionAb(c.unit, 'Cult Ambush'))) return;
        const body = (dead.components || []).find(c => c.role === 'bodyguard'), sheetName = String((body ? body.unit.sheet : dead.sheet).name || dead.name).toUpperCase(), ss = body ? body.models.length : dead.startingStrength;
        const cost = (COST[sheetName] || {})[ss]; if (cost == null) return; if ((pl.res.RESURGENCE || 0) < cost) { await game.notify(`Cult Ambush: ${dead.name} destruida; cuesta ${cost} Resurgence points y solo tienes ${pl.res.RESURGENCE || 0}.`, p); return; }
        if (!(await game.ask('cultAmbush', p, { unit: dead, cost, pool: pl.res.RESURGENCE }, () => false))) return; pl.res.RESURGENCE -= cost;
        const nu = R.makeUnit(R.loadDB(), sheetName, { owner: p, count: ss }); nu.location = 'reserves'; nu.flags.inAmbush = true; nu.models.forEach(m => { m.onBattlefield = false; }); game.units.push(nu);
        let pt = await game.ask('placeAmbushMarker', p, { radius: 8 }, () => null);
        if (!pt || !farFromEnemies(pt.x, pt.y)) { pt = null; const B = game.scenario.board || { w: 60, h: 44 }; for (let x = 2; x < B.w && !pt; x += 3) for (let y = 2; y < B.h && !pt; y += 3) if (farFromEnemies(x, y)) pt = { x, y }; }
        if (pt) pl.ambushMarkers.push({ x: pt.x, y: pt.y });
        await game.notify(`Cult Ambush: ${dead.name} destruida; gastas ${cost} Resurgence points (quedan ${pl.res.RESURGENCE}) y ${nu.name} vuelve en Cult Ambush${pt ? ' con un marcador' : '; no hay sitio para el marcador'}.`, p); });
      game.on('unitMoved', async (g, u) => { if (u.owner === p || U.unitKeywords(u).has('AIRCRAFT')) return;
        { const near8 = pl.ambushMarkers.filter(k => U.alive(u).some(m => G.hdist(m, { x: k.x, y: k.y, r: 0 }) <= 8 + 1e-9)); if (near8.length && g.offerStratagemWindow) await g.offerStratagemWindow('cultAmbush.enemyMoved', p, { active: u.owner, mover: u, markers: near8 }); }   // «just after an enemy unit ends a move within 8" of one or more of your Cult Ambush markers»
        const before = pl.ambushMarkers.length; const hit = pl.ambushMarkers.filter(k => !k._keep && U.alive(u).some(m => G.hdist(m, { x: k.x, y: k.y, r: 0 }) <= 8 + 1e-9)); pl.ambushMarkers.forEach(k => { delete k._keep; delete k.exempt; }); const keep = pl.ambushMarkers.filter(k => !hit.includes(k));
        for (const k of hit) {   // Underground Egress (TECTONIC FRAGDRILL): en vez de retirarlo, se mueve a 9" o menos de la fortificación y a más de 9" horizontales de todos los enemigos
          const fd = game.units.find(x => x.owner === p && x.location === 'battlefield' && U.alive(x).length && x.flags.undergroundEgress); if (!fd) continue;
          const foes = game.units.filter(x => x.owner !== p && x.location === 'battlefield' && U.alive(x).length).flatMap(U.alive); const c0 = U.alive(fd)[0];
          const okPt = (x, y) => U.alive(fd).some(m => G.hdist(m, { x, y, r: 0 }) <= 9 + 1e-9) && !foes.some(em => G.hdist(em, { x, y, r: 0 }) <= 9 + 1e-9);
          let pt = null; for (let rad = 2; rad <= 8 && !pt; rad += 2) for (let q = 0; q < 16 && !pt; q++) { const ang = q * Math.PI / 8, x = c0.x + Math.cos(ang) * rad, y = c0.y + Math.sin(ang) * rad; if (okPt(x, y)) pt = { x, y }; }
          if (!pt) continue; if (!(await game.ask('useUnitAbility', p, { unit: fd, ability: 'Underground Egress', text: 'Mover el marcador de Cult Ambush a 9" o menos de esta fortificación en vez de retirarlo' }, () => true))) continue;
          const sel = await game.ask('placeAmbushMarker', p, { radius: 9, reason: 'Underground Egress' }, () => null); if (sel && okPt(sel.x, sel.y)) pt = sel;
          k.x = pt.x; k.y = pt.y; keep.push(k); hit.splice(hit.indexOf(k), 1); await game.notify(`Underground Egress: un marcador de Cult Ambush se mueve a (${pt.x.toFixed(1)}, ${pt.y.toFixed(1)}) en vez de retirarse.`, p); }
        for (const k of hit.slice()) {   // Summon The Cult (ACOLYTE ICONWARD): una vez por batalla, en vez de retirar el marcador se coloca a ≤12" de un modelo con la habilidad y a más de 9" horizontales de todos los enemigos
          const key = 'summonCult:' + p; if ((game._abilUsed || new Set()).has(key)) break;
          const srcs = game.units.filter(x => x.owner === p && x.location === 'battlefield' && U.alive(x).length && x.flags.summonCult); if (!srcs.length) break;
          const foes = game.units.filter(x => x.owner !== p && x.location === 'battlefield' && U.alive(x).length).flatMap(U.alive), Bd = (game.scenario && game.scenario.board) || { w: 60, h: 44 };
          const okPt = (x, y) => x >= 0 && y >= 0 && x <= Bd.w && y <= Bd.h && srcs.some(sx => U.alive(sx).some(m => G.hdist(m, { x, y, r: 0 }) <= 12 + 1e-9)) && !foes.some(em => G.hdist(em, { x, y, r: 0 }) <= 9 + 1e-9);
          const c0 = U.alive(srcs[0])[0]; let pt = null; for (let rad = 2; rad <= 12 && !pt; rad += 2) for (let q = 0; q < 24 && !pt; q++) { const ang = q * Math.PI / 12, x = c0.x + Math.cos(ang) * rad, y = c0.y + Math.sin(ang) * rad; if (okPt(x, y)) pt = { x, y }; }
          if (!pt) break;   // si no es posible, la habilidad no se considera usada y el marcador se retira
          if (!(await game.ask('useUnitAbility', p, { unit: srcs[0], ability: 'Summon The Cult', text: 'Una vez por batalla: en vez de retirar el marcador de Cult Ambush, colócalo a 12" o menos de un modelo con esta habilidad y a más de 9" horizontales de todos los enemigos' }, () => true))) break;
          const sel = await game.ask('placeAmbushMarker', p, { radius: 12, reason: 'Summon The Cult' }, () => null); if (sel && okPt(sel.x, sel.y)) pt = sel;
          (game._abilUsed ||= new Set()).add(key); k.x = pt.x; k.y = pt.y; keep.push(k); hit.splice(hit.indexOf(k), 1); await game.notify(`Summon The Cult: un marcador de Cult Ambush se coloca en (${pt.x.toFixed(1)}, ${pt.y.toFixed(1)}) en vez de retirarse.`, p); }
        pl.ambushMarkers = keep;
        if (hit.length || pl.ambushMarkers.length < before) await game.notify('Un marcador de Cult Ambush es retirado (un modelo enemigo terminó un movimiento a 8" o menos).', p); });
      game.on('endOfMovement', async (g, who) => { if (who !== 1 - p) return;
        for (const k of pl.ambushMarkers.slice()) {
          const opts = game.units.filter(u => u.owner === p && u.location === 'reserves' && u.flags.inAmbush); if (!opts.length) break;
          const u = await game.ask('selectAmbushUnit', p, { options: opts, marker: k }, () => null); if (!u) continue;
          const near = m => Math.hypot(m.x - k.x, m.y - k.y);
          const liw = u.flags.lyingInWait != null && u.flags.lyingInWait === game.turn; const outrider = u.flags.outriderGangs || /outrider gangs/i.test(JSON.stringify(((u.sheet && u.sheet.rules && u.sheet.rules.abilities) || []).map(x => x.name))); const BB = game.scenario.board || { w: 60, h: 44 }; const ok = await game.ingressMove(u, p, liw ? { each: m => (near(m) + m.r <= 6 + 1e-9 ? null : 'Lying In Wait: todos los modelos deben quedar totalmente a 6" o menos del marcador'), after: () => game.engaged(u) ? 'Lying In Wait: no puede quedar en Engagement Range de enemigos' : null } : { each: m => (near(m) + m.r <= 3 + 1e-9 ? (outrider && Math.min(m.x, m.y, BB.w - m.x, BB.h - m.y) + m.r > 9 + 1e-9 ? 'Outrider Gangs: todos los modelos deben quedar totalmente a 9" o menos de un borde del campo de batalla' : null) : 'Todos los modelos deben quedar totalmente a 3" o menos del marcador'), after: () => (U.alive(u).some(m => near(m) <= m.r + 0.63 + 1e-6) ? null : 'Al menos un modelo debe estar en contacto de peana con el marcador') } );
          if (ok) { pl.ambushMarkers = pl.ambushMarkers.filter(x => x !== k); u.flags.inAmbush = false; u.hasIngressed = true; }
        } });
    }
    // ORKS — Da Boss: «At the start of the battle round, if a model with this ability is your WARLORD, gain 1CP.»
    { const pl = game.players[p]; game.on('startOfRound', async () => { const w = pl.warlord, wu = pl.warlordUnit; if (!w || !wu || w.destroyed) return; /* errata v1.7 (9-dic-2026): sin CP mientras el WARLORD esté destruido */ const comp = wu.components && wu.components.find(c => c.models && c.models.includes(w)); const src = comp && comp.unit ? comp.unit : wu;
        if (!(factionAb(src, 'Da Boss') || (factionAb(src, 'Waaagh!') && (U.unitKeywords(src).has('WARBOSS') || /^GHAZGHKULL/i.test(src.name))))) return; pl.cp += 1; await game.notify(`Da Boss: tu WARLORD (${wu.name}) tiene esta habilidad; ganas 1 CP.`, p); }); }
    // WARLORD (regla general: lo elige el jugador entre sus CHARACTER; SUPREME COMMANDER obliga)
    { const pl = game.players[p]; game.on('startOfBattle', async () => { if (pl.warlord) return;
        const cands = game.units.filter(u => u.owner === p && U.alive(u).some(m => U.modelKw(m).includes('CHARACTER') || U.unitKeywords(u).has('CHARACTER'))); if (!cands.length) return;
        const noWl = u0 => (u0.sheet && (u0.sheet.rules.abilities || []).some(a => /cannot be selected to be your warlord/i.test(String(a.text || '').replace(/[\u2019]/g, "'")))); const cands2 = cands.filter(u0 => !noWl(u0)); const forced = cands2.filter(u => (u.sheet && (u.sheet.rules.abilities || []).some(a => /SUPREME COMMANDER/i.test(a.text)))); const pool = forced.length ? forced : (cands2.length ? cands2 : cands);   // «This model cannot be selected to be your WARLORD» (Jokaero Weaponsmith)
        const c = pool.length === 1 ? pool[0] : await game.ask('selectWarlord', p, { options: pool }, () => pool[0]); const u = pool.includes(c) ? c : pool[0];
        pl.warlord = U.alive(u).find(m => U.modelKw(m).includes('CHARACTER')) || U.alive(u)[0]; pl.warlordUnit = u; await game.notify(`Tu WARLORD es ${u.name}.`, p); }); }
    // AELDARI — Battle Focus (Agile Manoeuvres) y Strands of Fate
    if (game.units.some(u => u.owner === p && U.unitKeywords(u).has('ASURYANI')) && game.units.filter(u => u.owner === p).every(u => U.unitKeywords(u).has('AELDARI'))) {
      const G3 = require('./geom'), pl = game.players[p]; pl.res = pl.res || {}; const pk = () => game.turn + ':' + game.phase; const usedAM = {};
      const holds = u => u.owner === p && u.location === 'battlefield' && U.alive(u).length && (factionAb(u, 'Battle Focus') || factionAb(u, ':Battle Focus') || !!u.flags.bfGranted);
      game.on('startOfRound', async () => { const lim = (game.pointsLimit && game.pointsLimit[p]) || 2000; pl.res.BF = (lim <= 1000 ? 2 : lim <= 2000 ? 4 : 6) + (pl.bfExtra || 0); await game.notify(`Battle Focus: recibes ${pl.res.BF} tokens de Battle Focus.`, p); });
      game.on('endOfRound', async () => { pl.res.BF = 0; });
      const fof = (u, name) => name === 'Fade Back' && u.flags.fleetOfFoot;   // Fleet Of Foot: sin token y sin límite por fase
      const can = (u, name, multi) => { if (!holds(u) || (!fof(u, name) && (pl.res.BF || 0) < 1)) return false; if (u.flags.agilePhase === pk()) return false; const k = pk() + name; if (!multi && !fof(u, name) && usedAM[k]) return false; return true; };
      const doIt = async (u, name, multi, effect) => { if (!can(u, name, multi)) return false;
        if (!(await game.ask('agileManoeuvre', p, { unit: u, name, tokens: pl.res.BF }, () => false))) return false;
        if (!fof(u, name)) { pl.res.BF -= 1; usedAM[pk() + name] = true; } u.flags.agilePhase = pk(); if (u.flags.indomitableWill) { const r = game.dice.d6(); await game.notify(`Indomitable Strength Of Will: D6 = ${r}${r >= 3 ? ' → ganas 1 token de Battle Focus.' : '.'}`, p); if (r >= 3) pl.res.BF += 1; } await effect(); await game.notify(`${u.name} realiza la Agile Manoeuvre ${name.toUpperCase()} (quedan ${pl.res.BF} tokens${fof(u, name) ? '; Fleet Of Foot: sin gastar token' : ''}).`, p); return true; };
      const pushEff = (u, ops, duration, label) => { const eff = { ops, target: u, player: p, stratagem: 'Agile Manoeuvre – ' + label, undo: [], duration, turn: game.turn }; game.activeEffects = game.activeEffects || []; game.activeEffects.push(eff); E.applyOps(game, eff); };
      const flitting = async u => doIt(u, 'Flitting Shadows', false, async () => { u.flags.noOverwatchTurn = game.turn; });
      game.on('unitSelectedToMove', async (g, u, type, who) => { if (who !== p || u.owner !== p) return;
        if (await doIt(u, 'Swift as the Wind', true, async () => pushEff(u, [{ k: 'unit.stat', stat: 'M', n: 2 + (pl.swiftExtra || 0) }], 'phase', 'Swift as the Wind'))) return;
        if (type === 'normal' && U.unitKeywords(u).has('VEHICLE') && await doIt(u, 'Star Engines', false, async () => { const d = game.dice.expr('D6') + 1; await game.notify(`Star Engines: +D6+1" al Movimiento de ${u.name} hasta el final de la fase (D6+1 = ${d}").`, p); pushEff(u, [{ k: 'unit.stat', stat: 'M', n: d }], 'phase', 'Star Engines'); })) return; await flitting(u); });
      game.on('unitSetUp', async (g, u, who) => { if (u.owner === p) await flitting(u); });
      game.on('beforeChargeRoll', async (g, u, who) => { if (u.owner === p) await flitting(u); });
      game.on('chargeMoveEnded', async (g, u, who) => { if (u.owner !== p) return; await doIt(u, 'Sudden Strike', false, async () => pushEff(u, [{ k: 'unit.pileDist', n: 6 }], 'turn', 'Sudden Strike')); });
      game.on('startOfMovement', async () => { for (const u of game.units.filter(x => x.owner === p)) u.flags.erStartPhase = new Set(game.engagedWith(u)); });
      const reactMove = async (name, cand) => { for (const u of cand) { if (U.unitKeywords(u).has('TITANIC')) continue;
          const did = await doIt(u, name, false, async () => { const d = game.dice.expr('D6') + 1 + (pl.agileD6 || 0); await game.runMove(u, p, 'normal', { maxFor: () => d, passMVEnemies: false }, {}); }); if (did) return; } };
      game.on('unitMoved', async (g, e, type) => { if (e.owner === p || type !== 'fallback') return; await reactMove('Opportunity Seized', game.units.filter(u => u.owner === p && holds(u) && u.flags.erStartPhase && u.flags.erStartPhase.has(e))); });
      game.on('afterShooting', async (g, e) => { if (e.owner === p || game.phase !== 'shooting') return; await reactMove('Fade Back', game.units.filter(u => u.owner === p && holds(u) && e.flags.hitUnits && e.flags.hitUnits.has(u))); });
    }
    if (game.units.filter(u => u.owner === p).length && game.units.filter(u => u.owner === p).every(u => U.unitKeywords(u).has('AELDARI'))) {
      const pl = game.players[p]; pl.fate = []; const prevF = game.actOfFaith; const pk = () => game.turn + ':' + game.phase;
      game.on('startOfBattle', async () => { if (!game.units.some(u => u.owner === p && factionAb(u, 'Strands Of Fate'))) return; let n = 6, d = Array.from({ length: n }, () => game.dice.d6());
        while (n > 1 && await game.ask('fateReroll', p, { dice: d.slice() }, () => false)) { n -= 1; d = Array.from({ length: n }, () => game.dice.d6()); }
        pl.fate = d; await game.notify(`Strands of Fate: tus dados de Destino son ${d.join(', ')}.`, p); });
      game.actOfFaith = async (kind, player, payload) => { const own = prevF ? await prevF(kind, player, payload) : null; if (own) return own;
        if (player !== p || !pl.fate.length || !['hit', 'wound', 'save', 'advance', 'charge', 'battleshock', 'damage'].includes(kind)) return null;
        const u = payload.unit; if (!u || u.owner !== p || !factionAb(u, 'Strands Of Fate') || pl.fatePhase === pk()) return null;
        const pick = await game.ask('useFateDice', p, { kind, unit: u, pool: pl.fate.slice(), options: pl.fate.map((v, i) => i), groupSize: payload.rolls.length }, () => null); if (pick === null || pick === undefined || pl.fate[pick] === undefined) return null;
        const v = pl.fate.splice(pick, 1)[0], out = payload.rolls.slice(); out[0] = v; pl.fatePhase = pk(); await game.notify(`${u.name}: usas un dado de Destino (${kind}): un dado se sustituye por ${v}.`, p); return out; };
    }
    // ADEPTUS CUSTODES — Martial Ka’tah / Aegis of the Emperor / Aquila Commander / Daughters of the Abyss (texto: armyrules/army_rules_11e.json)
    if (allHave(game, p, 'ADEPTUS CUSTODES')) {
      const kat = u => ((u.sheet && u.sheet.rules && u.sheet.rules.faction) || []).some(a => /^martial ka.tah$/i.test(String(a).trim()));
      const mine = () => game.units.filter(u => u.owner === p && u.location === 'battlefield' && U.alive(u).length);
      const det = () => (game.players[p].detachments || [game.players[p].detachment || '']).join(' | ');
      const push = (u, ops, label, duration, extra) => { const eff = { ops: ops.map(o => ({ ...o })), target: u, player: p, stratagem: label, undo: [], duration, turn: game.turn, ...(extra || {}) }; game.activeEffects = game.activeEffects || []; game.activeEffects.push(eff); E.applyOps(game, eff); return eff; };
      const FAV = [[/heralds of the throne|emissaries imperatus/i, 'Conservai'], [/talon sortie|solar watch/i, 'Calistus'], [/gilded guardians|aquilan shield/i, 'Salvus'], [/instruments of the emperor|dread host/i, 'Dacatarai'], [/wardens of the dark cells|shadowkeepers/i, 'Kaptaris'], [/magna imperator|emperor.s chosen/i, 'Rendax']];
      const fav = k => FAV.some(([re, n]) => n === k && re.test(det()));
      const foc = () => !!(game.baFocusedKatah && game.baFocusedKatah[p]) && game.phase === 'fight';   // BA Focused Ka’tah
      const use = async (u, opts, reason) => { if (foc()) { const st = game._baFocusedStance && game._baFocusedStance[p]; return (kat(u) && U.alive(u).length && st && opts.includes(st)) ? st : null; } if (!u.flags.readied || !U.alive(u).length) return null;
        const c = await game.ask('selectKatah', p, { unit: u, options: opts.concat(['(ninguno)']), reason }, () => '(ninguno)'); if (!opts.includes(c)) return null;
        u.flags.readied = false; await game.notify(`Martial Ka’tah: ${u.name} usa ${c.toUpperCase()}${fav(c) ? ' (Favoured Ka’tah: efecto adicional)' : ''} y deja de estar readied.`, p); return c; };
      // Master of Ka’tahs (Once per battle round, per unit): «If this unit is not readied, you can use this ability. If you do, this unit is readied.» Sin momento fijado: se ofrece al inicio de cada fase.
      const masterK = u => ((u.sheet && u.sheet.rules && u.sheet.rules.abilities) || []).some(a => /^master of ka.tahs/i.test(String(a.name).trim()));
      for (const ev of ['startOfCommand', 'startOfMovement', 'startOfShooting', 'startOfCharge', 'startOfFight']) game.on(ev, async () => {
        for (const u of mine().filter(x => masterK(x) && !x.flags.readied && x.flags.masterRound !== game.round)) {
          if (!(await game.ask('masterKatahs', p, { unit: u }, () => true))) continue;
          u.flags.masterRound = game.round; u.flags.readied = true; await game.notify(`Master of Ka’tahs: ${u.name} queda readied (una vez por ronda).`, p); } });
      // «At the start of your Command phase, friendly ADEPTUS CUSTODES units with this ability are readied.»
      game.on('startOfCommand', async (g, who) => { if (who !== p) return;
        for (const u of mine()) if (kat(u)) u.flags.readied = true;
        for (const u of mine().filter(x => x.flags.readied)) {
          const c = await use(u, ['Conservai'], 'Martial Ka’tah (fase de Mando)'); if (!c) continue;
          push(u, [{ k: 'unit.flag', flag: 'actionWhileEngaged' }, { k: 'unit.flag', flag: 'actionWhileShocked' }, { k: 'unit.flag', flag: 'shootAfterAction' }].concat(fav('Conservai') ? [{ k: 'unit.actionAfterMove' }] : []), 'Conservai', 'turn'); } });
      // CALISTUS: «Your Movement phase, when a friendly readied unit is selected to move … can move through all types of model.»
      game.on('unitSelectedToMove', async (g, u, type, who) => { if (who !== p || u.owner !== p || !u.flags.readied) return;
        if (!(await use(u, ['Calistus'], 'Martial Ka’tah (selección para mover)'))) return;
        const prev = u.flags.mtm; u.flags.mtm = { models: true, terrain: true, types: [type] };
        push(u, fav('Calistus') ? [{ k: 'unit.moveBonus', n: 2 }] : [], 'Calistus', 'phase').undo.push(() => { u.flags.mtm = prev; }); });
      // SALVUS: «Your unit can ignore modifiers to your unit’s: BS. Hit rolls and wound rolls.»
      game.on('unitSelectedToShoot', async (g, u, who) => { if (who !== p || u.owner !== p || !u.flags.readied) return;
        if (!(await use(u, ['Salvus'], 'Martial Ka’tah (selección para disparar)'))) return;
        push(u, [{ k: 'atk.ignoreMods', scope: 'all', skill: true, hit: true, wound: true }].concat(fav('Salvus') ? [{ k: 'wep.R', scope: 'ranged', n: 6 }] : []), 'Salvus', 'phase'); });
      // DACATARAI / KAPTARIS (inicio de la fase de Lucha)
      const kapUsed = new Set();
      ((game._katah ||= {})[p]) = async (u, c) => {
        if (c === 'Dacatarai') { push(u, [{ k: 'atk.rr', scope: 'melee', what: 'hit', v: 1, cond: { notKw: ['MONSTER', 'VEHICLE'] } }], 'Dacatarai', 'phase'); if (fav('Dacatarai')) u.flags.dacFav = true; }
      else { push(u, [{ k: 'def.mod', scope: 'melee', stat: 'to hit', n: -1 }], 'Kaptaris', 'phase');
        if (fav('Kaptaris')) { const es = game.engagedWith(u).filter(e => !kapUsed.has(game.turn + ':' + e.id)); if (es.length) { const t = await game.ask('selectKatahTarget', p, { options: es, reason: 'Kaptaris (Favoured): el rival hace battle-shock con -1' }, () => es[0]); if (t && es.includes(t)) { kapUsed.add(game.turn + ':' + t.id);
          const r = U.battleShockRoll(t, { twoD6: () => game.dice.twoD6() - 1 }); await game.notify(`Kaptaris: ${t.name} hace una tirada de battle-shock con -1: ${r.roll} → ${r.success ? 'superada' : 'fallada'}.`, p); } } } }
      };
      game.applyKatahStance = async (u, c) => { const f = game._katah && game._katah[u.owner]; if (f) await f(u, c); return !!f; };
      game.on('startOfFight', async () => { if (game.baFocusedKatah && game.baFocusedKatah[p] && game.baFocusedPick) await game.baFocusedPick(p); for (const u of mine().filter(x => x.flags.readied || (foc() && kat(x)))) {
        const c = await use(u, ['Dacatarai', 'Kaptaris'], 'Martial Ka’tah (inicio de la fase de Lucha)'); if (!c) continue;
        await game.applyKatahStance(u, c); } });
      game.on('endOfFight', async () => { for (const u of game.units) if (u.owner === p && u.flags.dacFav) delete u.flags.dacFav; });
      // RENDAX: «Fight phase, when a friendly readied unit is selected to fight … melee attacks have [Lethal Hits: Monster/Vehicle]»
      game.on('unitSelectedToFight', async (g, u, who) => { if (who !== p && u.owner !== p) return; if (u.owner !== p || (!u.flags.readied && !(foc() && kat(u)))) return;
        if (!(await use(u, ['Rendax'], 'Martial Ka’tah (selección para luchar)'))) return;
        push(u, [{ k: 'atk.abil', scope: 'melee', abil: 'LETHAL HITS', cond: { kw: ['MONSTER', 'VEHICLE'] } }], 'Rendax', 'phase');
        if (fav('Rendax')) { const es = game.engagedWith(u).filter(e => U.unitKeywords(e).has('MONSTER') || U.unitKeywords(e).has('VEHICLE')); if (es.length) { const t = await game.ask('selectKatahTarget', p, { options: es, reason: 'Rendax (Favoured): tirada de heridas mortales' }, () => es[0]); if (t && es.includes(t)) { const r = game.dice.d6(), n = r <= 2 ? 1 : r <= 5 ? game.dice.expr('D3') : 3; await game.notify(`Rendax: D6 = ${r} → ${t.name} sufre ${n} heridas mortales.`, p); await require('./attack').mortalWoundsA(game.ctx(), t, n); await game.flushDestroyed(); } } } });
      // AEGIS OF THE EMPEROR: «Feel No Pain 5+ against mortal wounds.»
      const AEG = [{ k: 'unit.fnp', x: 5, vs: 'mortal' }];
      game.on('startOfRound', async () => { if (game.round !== 1) return; for (const u of game.units.filter(x => x.owner === p && U.unitKeywords(x).has('ADEPTUS CUSTODES') && !x.flags.aegis)) { u.flags.aegis = true; push(u, AEG, 'Aegis of the Emperor', 'battle'); } });
      // AQUILA COMMANDER: «At the start of the battle round, if a model with this ability is your WARLORD, gain 1CP.»
      game.on('startOfRound', async () => { const w = game.players[p].warlord; if (!w || w.destroyed) return; const wu = game.players[p].warlordUnit; if (!wu) return;
        if (!(U.unitKeywords(wu).has('SHIELD-CAPTAIN') || /shield-captain/i.test(wu.name))) return;
        game.players[p].cp += 1; await game.notify('Aquila Commander: ganas 1CP (tu WARLORD tiene esta habilidad).', p); });
      // DAUGHTERS OF THE ABYSS (FNP 3+ contra ataques psíquicos) + Psychic Null (Aura 6", FNP 5+ psíquico para ADEPTUS CUSTODES amigos)
      const dau = u => ((u.sheet && u.sheet.rules && u.sheet.rules.abilities) || []).find(a => /^daughters of the abyss$/i.test(String(a.name).trim()));
      const G = require('./geom');
      game.on('startOfRound', async () => { if (game.round !== 1) return; for (const u of game.units.filter(x => x.owner === p && dau(x) && !x.flags.dauApplied)) { u.flags.dauApplied = true;
        push(u, [{ k: 'unit.fnp', x: 3, vs: 'psychic' }].concat(/mortal/i.test(dau(u).text || '') ? [{ k: 'unit.fnp', x: 3, vs: 'mortal' }] : []), 'Daughters of the Abyss', 'battle'); } });
      const nullRefresh = () => { const src = mine().filter(u => dau(u)).flatMap(u => U.alive(u));
        for (const u of game.units) { if (u.owner !== p || !U.unitKeywords(u).has('ADEPTUS CUSTODES')) continue;
          for (const m of U.alive(u)) { const near = u.location === 'battlefield' && src.some(s => s.unit !== u && G.hdist(s, m) <= 6 + 1e-9) || (u.location === 'battlefield' && dau(u) && src.some(s => s.unit === u)); if (near) m.mods.fnpPsyNull = 5; else delete m.mods.fnpPsyNull; } } };
      for (const ev of ['startOfRound', 'startOfTurn', 'startOfCommand', 'unitMoved', 'unitSetUp', 'startOfShooting', 'startOfFight', 'unitSelectedToShoot', 'unitSelectedToFight', 'modelDestroyed', 'unitDestroyed']) game.on(ev, async () => nullRefresh());
    }
    // THOUSAND SONS — Cabal of Sorcerers (Rituales) / Pact of Sorcery (texto: armyrules/army_rules_11e.json; Channel the Warp: «Optionally, you can roll one additional D6» + FAQ)
    if (game.units.some(u => u.owner === p && factionAb(u, 'Cabal Of Sorcerers')) && game.units.filter(u => u.owner === p).every(u => { const k = U.unitKeywords(u); return k.has('THOUSAND SONS') || k.has('SCINTILLATING LEGIONS') || k.has('LEGIONES DAEMONICA'); })) {
      const T = require('./terrain'), G = require('./geom'), A2 = require('./attack');
      const own = u => { const k = U.unitKeywords(u); return k.has('THOUSAND SONS') || k.has('SCINTILLATING LEGIONS'); };
      const casters = () => { const out = []; for (const u of game.units) { if (u.owner !== p || u.location !== 'battlefield') continue; const f = ((u.sheet && u.sheet.rules && u.sheet.rules.faction) || []).find(a => /^cabal of sorcerers/i.test(a)) || (u.flags.cabalGrantedFn && u.flags.cabalGrantedFn(u) ? 'Cabal of Sorcerers' : null); if (!f) continue;
        const ms = U.alive(u); if (/model/i.test(f)) { const m = u.models[0]; if (m && !m.destroyed) out.push(m); } else out.push(...ms); } return out; };
      const vis = (m, t) => U.alive(t).some(o => T.visible(m, o, game.env()));
      const near = (m, t, d) => U.alive(t).some(o => G.hdist(m, o) <= d + 1e-9);
      const push = (u, ops, label, extra) => { const eff = { ops: ops.map(o => ({ ...o })), target: u, player: p, stratagem: label, undo: [], duration: 'phase', turn: game.turn, ...(extra || {}) }; game.activeEffects = game.activeEffects || []; game.activeEffects.push(eff); E.applyOps(game, eff); return eff; };
      const foes = m => game.units.filter(e => e.owner !== p && e.location === 'battlefield' && U.alive(e).length && near(m, e, 24) && vis(m, e));
      const RIT = {
        "Destiny’s Ruin": { wc: 5, ok: m => foes(m).length > 0, run: async (m, res) => { const t = await pickT(foes(m), 'Destiny’s Ruin'); if (!t) return; const all = res >= 10;
          for (const u of game.units.filter(x => x.owner === p && own(x) && x.location !== 'gone')) push(u, [{ k: 'atk.rr', scope: 'all', what: 'hit', v: all ? 'all' : 1, onlySel: true }], 'Destiny’s Ruin', { selected: t });
          await game.notify(`Destiny’s Ruin: contra ${t.name} los modelos THOUSAND SONS / SCINTILLATING LEGIONS repiten ${all ? 'las tiradas de impactar' : 'impactos de 1'} hasta el final de la fase.`, p); } },
        "Temporal Surge": { wc: 6, ok: m => game.units.some(u => u.owner === p && own(u) && u.location === 'battlefield' && U.alive(u).length && !game.engagedWith(u).length && near(m, u, 24) && vis(m, u)), run: async (m, res) => {
          const c = game.units.filter(u => u.owner === p && own(u) && u.location === 'battlefield' && U.alive(u).length && !game.engagedWith(u).length && near(m, u, 24) && vis(m, u)); const u = await pickT(c, 'Temporal Surge'); if (!u) return;
          const d = res >= 10 ? 6 : game.dice.d6(); await game.notify(`Temporal Surge: ${u.name} puede hacer un movimiento normal de hasta ${res >= 10 ? '6' : 'D6 = ' + d}".`, p);
          const spec = { maxFor: () => d, passMVEnemies: true, after: () => game.engagedNoAir(u).length ? 'Tras mover, la unidad debe estar sin enganchar' : null };
          await game.runMove(u, p, 'normal', spec, {}); game.tf(u).noCharge = true; } },
        "Doombolt": { wc: 7, ok: m => foes(m).some(e => loneOk(m, e)), run: async (m, res) => { const t = await pickT(foes(m).filter(e => loneOk(m, e)), 'Doombolt'); if (!t) return;
          const n = res >= 11 ? game.dice.expr('D3') + 3 : game.dice.expr('D3'); await game.notify(`Doombolt: ${t.name} sufre ${n} heridas mortales.`, p); (t.flags.psyHits ||= []).push({ k: game.turn + ':' + game.phase, model: m, unit: m.unit }); await A2.mortalWoundsA(game.ctx(), t, n); await game.flushDestroyed(); } },
        "Twist of Fate": { wc: 9, ok: m => foes(m).length > 0, run: async (m, res) => { const t = await pickT(foes(m), 'Twist of Fate'); if (!t) return; const n = res >= 12 ? 2 : 1;
          for (const u of game.units.filter(x => x.owner === p && own(x) && x.location !== 'gone')) push(u, [{ k: 'atk.mod', scope: 'all', stat: 'ap', n, onlySel: true }], 'Twist of Fate', { selected: t });
          await game.notify(`Twist of Fate: contra ${t.name} los ataques de tus THOUSAND SONS / SCINTILLATING LEGIONS mejoran su AP en ${n} hasta el final de la fase.`, p); } },
      };
      function loneOk(m, e) { const lone = U.unitHas(e, 'LONE OPERATIVE') && !e.attached; return !(lone && !near(m, e, 12)); }
      async function pickT(opts, why) { if (!opts.length) return null; if (opts.length === 1) return opts[0]; const t = await game.ask('selectRitualTarget', p, { options: opts, reason: why }, () => opts[0]); return opts.includes(t) ? t : opts[0]; }
      game.on('startOfShooting', async (g, who) => { if (who !== p) return;
        const done = new Set(), used = new Set(), cnt = new Map();
        for (;;) {
          const cs = casters().filter(m => !done.has(m.id)), rs = Object.keys(RIT).filter(r => !used.has(r) && cs.some(m => RIT[r].ok(m))); if (!cs.length || !rs.length) break;
          const m = await game.ask('selectRitualCaster', p, { options: cs, rituals: rs, reason: 'Cabal of Sorcerers' }, () => null); if (!m || !cs.includes(m)) break;
          const okR = rs.filter(r => RIT[r].ok(m)); const r = await game.ask('selectRitual', p, { model: m, options: okR.concat(['(ninguno)']), reason: 'Cabal of Sorcerers' }, () => '(ninguno)'); if (!okR.includes(r)) break;
          { const mx = (m.unit && m.unit.flags && m.unit.flags.ritualMax) || 1, c1 = (cnt.get(m.id) || 0) + 1; cnt.set(m.id, c1); if (c1 >= mx) done.add(m.id); } used.add(r);
          let dice = game.dice.rollN(2), ch = false;
          if (await game.ask('channelWarp', p, { model: m, ritual: r, rolls: dice.slice(), warpCharge: RIT[r].wc }, () => false)) { ch = true; dice = dice.concat(game.dice.d6()); }
          if (ch && game.offerStratagemWindow) { game._rt = { model: m, redo: false }; await game.offerStratagemWindow('shooting.ritualTest', p, { unit: m.unit, model: m, active: p }); const redo = game._rt.redo; game._rt = null; if (redo) { dice = game.dice.rollN(dice.length); await game.notify(`Arcane Focus: se repiten todos los D6 del test Psíquico: ${dice.join(', ')}.`, p); } }
          const dup = new Set(dice).size < dice.length;
          await game.notify(`Cabal of Sorcerers: ${m.unit.name} intenta ${r} (Warp Charge ${RIT[r].wc}). Dados: ${dice.join(', ')}${ch ? ' (Channel the Warp)' : ''}.`, p);
          if (ch && dup) { const n = game.dice.expr('D3'); await game.notify(`Dobles o triples: ${m.unit.name} sufre ${n} heridas mortales.`, p); await A2.mortalWoundsA(game.ctx(), m.unit, n); await game.flushDestroyed(); }
          if (m.destroyed) { await game.notify(`${r}: el modelo ha sido destruido; el Ritual no se manifiesta.`, p); continue; }
          const total = dice.reduce((a, b) => a + b, 0) + ((m.unit && m.unit.flags && m.unit.flags.ritualBonus) || 0) + Math.max((game.psyTestBonusFns || []).some(f => f(m, ch)) ? 1 : 0, Math.min(2, m.snareBonus || 0));   // Immaterial Flare: +1 no acumulable con otros modificadores   // Spirit Snare: +1 (máx. +2) al resultado del test psíquico
          if (total >= RIT[r].wc) { await game.notify(`${r}: resultado ${total} ≥ ${RIT[r].wc}: ¡se manifiesta!`, p); await RIT[r].run(m, total); await game.trigger('ritualManifested', m, r, p); } else await game.notify(`${r}: resultado ${total} < ${RIT[r].wc}: falla.`, p);
        } });
    }
    // CHAOS DAEMONS — The Shadow of Chaos / Daemonic Manifestation / Daemonic Terror (texto: armyrules/army_rules_11e.json + FAQ)
    if (allHave(game, p, 'LEGIONES DAEMONICA')) {
      const G = require('./geom'), A2 = require('./attack');
      const cache = {};
      const zones = () => {   // «At the start of any phase …» (se fija la primera vez que se consulta en la fase; el control de objetivos solo cambia al final de la fase)
        const key = game.turn + ':' + game.phase; if (cache.key === key) return cache.z;
        const z = { own: true, nml: false, opp: false }; cache.key = key; cache.z = z;
        if (!game.areaPred || !game.scenario) return z;
        const pz = game.areaPred('zone', p), oz = game.areaPred('zone', 1 - p), os = (game.scenario.objectives || []);
        const nm = os.filter(o => !pz(o.y, o.x) && !oz(o.y, o.x)), od = os.filter(o => oz(o.y, o.x));
        const half = list => list.length > 0 && list.filter(o => o.controller === p).length * 2 >= list.length;   // FAQ: sin objetivos en la zona no se activa
        z.nml = half(nm); z.opp = half(od); return z; };
      const shExt = []; const within = u => within0(u) || (u.location === 'battlefield' && shExt.some(f => f(u))); game.shadowOfChaos = game.shadowOfChaos || {}; game.shadowOfChaos[p] = { within, ext: shExt };   // shExt: reglas de destacamento que amplían la Shadow of Chaos
      const within0m = ms => { if (!game.areaPred) return false; const z = zones(), pz = game.areaPred('zone', p), oz = game.areaPred('zone', 1 - p);
        if (z.own && game.unitWithin(ms, pz)) return true; if (z.opp && game.unitWithin(ms, oz)) return true;
        if (z.nml && game.unitWithin(ms, (x, y) => !pz(x, y) && !oz(x, y))) return true; return false; };
      const within0 = u => u.location === 'battlefield' && within0m(U.alive(u)); game.shadowOfChaos[p].withinModels = within0m;
      const BIG = ['BLOODTHIRSTER', 'GREAT UNCLEAN ONE', 'KAIROS FATEWEAVER', 'KEEPER OF SECRETS', 'LORD OF CHANGE', 'ROTIGUS', 'SHALAXI HELBANE', 'SKARBRAND'];
      const bigNear = u => game.units.some(b => b.owner === p && b.location === 'battlefield' && U.alive(b).length && (BIG.includes(String(b.name).toUpperCase()) || [...U.unitKeywords(b)].some(k => BIG.includes(k))) && U.alive(b).some(bm => U.alive(u).some(um => G.hdist(bm, um) <= 6 + 1e-9)));
      U.bsHooks.push({ game,
        mod: u => { if (u.owner === p) return (U.unitKeywords(u).has('LEGIONES DAEMONICA') && within(u)) ? 1 : 0; return (within(u) || bigNear(u)) ? -1 : 0; },
        after: (u, r) => { const pp = u.owner;
          if (pp === p) { if (!r.success || !U.unitKeywords(u).has('LEGIONES DAEMONICA') || !within(u)) return;
            if (U.unitKeywords(u).has('BATTLELINE')) { const n = game.dice.expr('D3'); let back = 0; for (const m of u.models.filter(x => x.destroyed && !U.modelKw(x).includes('CHARACTER'))) { if (back >= n) break; const pos = E.returnSlot(game, u, m); if (!pos) break; m.x = pos.x; m.y = pos.y; m.destroyed = false; m.wounds = m.prof.W; m.onBattlefield = true; m.pendingRemoval = false; back++; }
              game.notify(`Daemonic Manifestation: ${u.name} supera battle-shock y recupera ${back} modelos destruidos (hasta D3 = ${n}).`, p); }
            else { const n = game.dice.expr('D3'), h = U.alive(u).find(m => m.wounds < m.prof.W); if (h) { const g = Math.min(n, h.prof.W - h.wounds); h.wounds += g; game.notify(`Daemonic Manifestation: ${u.name} supera battle-shock y un modelo recupera ${g} heridas.`, p); } } }
          else if (pp !== p && !r.success && (within(u) || bigNear(u))) { const n = game.dice.expr('D3'); game.notify(`Daemonic Terror: ${u.name} falla el battle-shock y sufre ${n} heridas mortales.`, pp); A2.mortalWounds(game.ctx(), u, n); } } });
    }
    // IMPERIAL KNIGHTS — Bondsman (texto: armyrules/army_rules_11e.json; las habilidades «(Bondsman)» de cada ficha: armyrules/bondsman_11e.json, Wahapedia 11ª)
    if (game.units.some(u => u.owner === p && U.unitKeywords(u).has('IMPERIAL KNIGHTS'))) {
      const G = require('./geom');
      { const mine = game.units.filter(u => u.owner === p), ik = mine.filter(u => U.unitKeywords(u).has('IMPERIAL KNIGHTS')); if (ik.length * 2 > mine.length) require('./chivalric').install(game, p); }   // Code Chivalric: «If your Army Faction is IMPERIAL KNIGHTS»
      const BD = {
        'CERASTUS KNIGHT ACHERON': { name: 'Acheron’s Duty', fight: true, ops: [] },
        'CERASTUS KNIGHT ATRAPOS': { name: 'Atrapos’ Duty', ops: [{ k: 'atk.rr', scope: 'all', what: 'hit', v: 'all', cond: { kw: ['TITANIC', 'TOWERING'] } }, { k: 'atk.rr', scope: 'all', what: 'wound', v: 'all', cond: { kw: ['TITANIC', 'TOWERING'] } }] },
        'CERASTUS KNIGHT CASTIGATOR': { name: 'Castigator’s Duty', ops: [{ k: 'atk.abil', scope: 'ranged', abil: 'SUSTAINED HITS 1' }, { k: 'atk.mod', scope: 'ranged', stat: 'ap', n: 1 }] },
        'CERASTUS KNIGHT LANCER': { name: 'Lancer’s Duty', ops: [{ k: 'unit.elig', do: 'declare a charge', after: 'advanced' }] },
        'KNIGHT CRUSADER': { name: 'Crusader’s Duty', ops: [{ k: 'atk.mod', scope: 'ranged', stat: 'to hit', n: 1 }] },
        'KNIGHT DEFENDER': { name: 'Defender’s Duty', ops: [{ k: 'def.dmg', n: -1 }] },
        'KNIGHT ERRANT': { name: 'Errant’s Duty', ops: [{ k: 'unit.advReroll' }, { k: 'atk.abil', scope: 'ranged', abil: 'ASSAULT' }] },
        'KNIGHT GALLANT': { name: 'Gallant’s Duty', ops: [{ k: 'unit.flag', flag: 'rrCharge' }, { k: 'atk.rr', scope: 'melee', what: 'hit', v: 'all' }] },
        'KNIGHT PRECEPTOR': { name: 'Mentor', ops: [{ k: 'atk.rr', scope: 'all', what: 'wound', v: 'all', cond: { fn: (g2, att, model, tgt) => !!tgt && g2.units.some(x => x.owner === att.owner && String(x.name).toUpperCase() === 'KNIGHT PRECEPTOR' && U.alive(x).length && x.quarry === tgt) } }] },   // Mentor (Bondsman): repetir herir contra la presa del Preceptor
        'KNIGHT PALADIN': { name: 'Paladin’s Duty', ops: [{ k: 'atk.abil', scope: 'all', abil: 'LETHAL HITS' }, { k: 'atk.abil', scope: 'melee', abil: 'LANCE' }] },
        'KNIGHT WARDEN': { name: 'Warden’s Duty', ops: [{ k: 'atk.abil', scope: 'all', abil: 'SUSTAINED HITS 1' }, { k: 'atk.abil', scope: 'ranged', abil: 'IGNORES COVER' }] },
        'QUESTORIS KNIGHT MAGAERA': { name: 'Magaera’s Duty', ops: [{ k: 'atk.mod', scope: 'ranged', stat: 's', n: 1, cond: { closest: 999 } }, { k: 'atk.mod', scope: 'ranged', stat: 'ap', n: 1, cond: { closest: 999 } }] },
        'QUESTORIS KNIGHT STYRIX': { name: 'Styrix’s Duty', post: true, ops: [] } };
      const key = u => String(u.name).toUpperCase(), bonds = () => game.units.filter(u => u.owner === p && u.location === 'battlefield' && U.alive(u).length && BD[key(u)]);
      const affected = u => !!u.flags.bondsman;
      game.on('startOfCommand', async (g, who) => { if (who !== p) return;
        let first = true; for (const b of bonds()) { const ex = (game.bondsmanFn && first) ? (game.bondsmanFn(p) || {}) : {}; const maxN = ex.n || 1, rng = ex.range || 12, picked = [];
          if (game.units.some(a => a.owner === p && a.location === 'battlefield' && U.alive(a).length && U.unitKeywords(a).has('ARMIGER') && !affected(a) && U.alive(a).some(am => U.alive(b).some(bm => G.hdist(am, bm) <= 18 + 1e-9)))) await game.offerStratagemWindow('command.bondsmanUsed', p, { unit: b, active: p });   // Helm Conditioning
          const rng2 = Math.max(rng, b.flags.bondsmanRange || 0);
          for (let k = 0; k < maxN; k++) { const cand = game.units.filter(a => a.owner === p && a.location === 'battlefield' && U.alive(a).length && U.unitKeywords(a).has('ARMIGER') && !affected(a) && U.alive(a).some(am => U.alive(b).some(bm => G.hdist(am, bm) <= rng2 + 1e-9)));
            if (!cand.length) break; const a = await game.ask('selectBondsman', p, { bondsman: b, ability: BD[key(b)].name, options: cand }, () => null); if (!a || !cand.includes(a)) break; picked.push(a);
            const D = BD[key(b)], eff = { ops: D.ops.map(o => ({ ...o })), target: a, player: p, stratagem: D.name + ' (Bondsman)', undo: [], duration: 'nextCommand', turn: game.turn }; game.activeEffects = game.activeEffects || []; game.activeEffects.push(eff); E.applyOps(game, eff);
            a.flags.bondsman = key(b); eff.undo.push(() => { if (a.flags.bondsman === key(b)) delete a.flags.bondsman; });
            await game.notify(`Bondsman: ${a.name} queda afectado por ${D.name} hasta el inicio de tu siguiente fase de Mando.`, p); }
          if (picked.length) first = false; } });
      const bsm = async (t, why) => { const r = U.battleShockRoll(t, { twoD6: () => game.dice.twoD6() - 1 }); await game.notify(`${why}: ${t.name} hace battle-shock con -1: ${r.roll} → ${r.success ? 'superada' : 'fallada'}.`, p); };
      game.on('startOfFight', async () => { for (const a of game.units.filter(x => x.owner === p && x.flags.bondsman === 'CERASTUS KNIGHT ACHERON' && x.location === 'battlefield' && U.alive(x).length)) for (const e of game.engagedWith(a)) await bsm(e, 'Acheron’s Duty'); });
      const styrix = async u => { if (u.owner !== p || u.flags.bondsman !== 'QUESTORIS KNIGHT STYRIX') return; const hit = [...(u.flags.hitUnits || [])].filter(t => U.alive(t).length); if (!hit.length) return;
        const t = hit.length === 1 ? hit[0] : await game.ask('selectBondsmanTarget', p, { options: hit, ability: 'Styrix’s Duty' }, () => hit[0]); await bsm(hit.includes(t) ? t : hit[0], 'Styrix’s Duty'); };
      game.on('afterShooting', async (g, u) => styrix(u)); game.on('afterFight', async (g, u) => styrix(u));
    }
    // WORLD EATERS — Blessings of Khorne (requisitos de dados leídos del HTML de Wahapedia: cruD<n>w)
    if (allHave(game, p, 'WORLD EATERS')) {
      const BL = [['Unbridled Bloodlust', 1, null, [{ k: 'unit.chargeMod', n: 1 }]], ['Rage-fuelled Invigoration', 2, null, [{ k: 'unit.pileDist', n: 6 }]], ['Total Carnage', 3, null, [{ k: 'fightOnDeath', roll: 4 }]],
        ['Martial Excellence', 4, 1, [{ k: 'atk.abil', scope: 'melee', abil: 'SUSTAINED HITS 1' }]], ['Warp Blades', 5, 2, [{ k: 'atk.abil', scope: 'melee', abil: 'LETHAL HITS' }]], ['Decapitating Strikes', 6, 3, [{ k: 'atk.abil', scope: 'melee', abil: 'DEVASTATING WOUNDS', cond: { kw: ['INFANTRY'] } }]]];
      // Butchers of Khorne: tirada de Blessings adicional con una única Blessing activa para las unidades indicadas hasta el final de la fase
      game.blessingsOnce = async (targets, label) => { const dice = Array.from({ length: 8 }, () => game.dice.d6()); await game.notify(`${label}: tirada de Blessings of Khorne 8D6 = ${dice.join(', ')}.`, p); const opts = [];
        for (const [name, d2, d3] of BL) for (let v = 1; v <= 6; v++) { const c = dice.filter(x => x === v).length; if (v >= d2 && c >= 2) opts.push({ name, use: [v, v], label: `${name} (doble ${v})` }); if (d3 && v >= d3 && c >= 3) opts.push({ name, use: [v, v, v], label: `${name} (triple ${v})` }); }
        if (!opts.length) { await game.notify(`${label}: ningún resultado activa una Blessing.`, p); return; } const c = await game.ask('selectBlessing', p, { options: opts, dice }, () => opts[0]); if (!c || !opts.includes(c)) return;
        for (const u of targets) { const eff = { ops: BL.find(b => b[0] === c.name)[3].map(o => ({ ...o })), target: u, player: p, stratagem: label + ' – ' + c.name, undo: [], duration: 'phase', turn: game.turn, round: game.round, phase: game.phase }; (game.activeEffects ||= []).push(eff); E.applyOps(game, eff); }
        await game.notify(`${label}: Blessing of Khorne activa hasta el final de la fase: ${c.name}.`, p); };
      const runBlessings = async (maxN, label) => { const hold = game.units.filter(u => u.owner === p && u.location === 'battlefield' && U.alive(u).length && (factionAb(u, 'Blessings Of Khorne') || u.flags.grantedBlessings)); if (!hold.length) return;
        await game.trigger('beforeBlessingsRoll', p); const bs = game.players[p].bloodshed || 0; game.players[p].bloodshed = 0; const extraD6 = game.units.filter(x => x.owner === p && x.location === 'battlefield' && U.alive(x).length && x.flags && x.flags.blessingsExtraD6).reduce((q, x) => q + x.flags.blessingsExtraD6, 0); let dice = Array.from({ length: ((game.baSlaughter && game.baSlaughter[p]) ? 4 : 8) + bs + extraD6 }, () => game.dice.d6());   // BA Slaughterers’ Glory: 4D6   // Idol of Blessed Blood: +1D6 por modelo en el campo
        await game.notify(`Blessings of Khorne: tirada de ${dice.length}D6${bs ? ` (incluye ${bs} por puntos de Bloodshed de Icon Of Khorne)` : ''} = ${dice.join(', ')}.`, p);
        // Angron — The Blood God’s Favour: «Each time you make a Blessings of Khorne roll, if this model is on the battlefield, you can re-roll up to six of the D6 rolled.»
        { const an = game.units.find(x => x.owner === p && x.location === 'battlefield' && U.alive(x).length && x.flags.mode && x.flags.mode['Wrathful Presence'] === 'The Blood God’s Favour');
          if (an) { const opts = dice.map((v, i) => `Dado ${i + 1}: ${v}`);
            const pick = await game.ask('bloodGodReroll', p, { unit: an, options: opts, dice }, () => opts.filter((o, i) => dice.filter(x => x === dice[i]).length === 1).slice(0, 6));
            const idx = (Array.isArray(pick) ? pick : []).filter(o => opts.includes(o)).slice(0, 6).map(o => opts.indexOf(o));
            if (idx.length) { for (const i of [...new Set(idx)]) dice[i] = game.dice.d6(); await game.notify(`The Blood God’s Favour: ${an.name} repite ${new Set(idx).size} dado(s) → ${dice.join(', ')}.`, p); } } }
        for (const f of (game.blessingsRerollAll || [])) { if (await f()) { dice = dice.map(() => game.dice.d6()); await game.notify(`Chosen of Khorne: repites todos los dados de la tirada de Blessings of Khorne → ${dice.join(', ')}.`, p); break; } }   // BA Chosen of Khorne
        
        const rib = game.units.filter(x => x.owner === p && x.destroyed && !U.alive(x).length && x.location !== 'embarked' && ((x.sheet && x.sheet.rules && x.sheet.rules.abilities) || []).some(ab => /^reborn in blood$/i.test(String(ab.name))));   // Angron: Reborn In Blood
        if (rib.length && dice.filter(x => x === 6).length >= 3) { const an = rib[0];
          if (await game.ask('useUnitAbility', p, { unit: an, ability: 'Reborn In Blood', text: `Usa un triple 6 para que ${an.name} deje de estar destruido (8 heridas) y se coloque con Deep Strike en el paso de Refuerzos de tu próxima fase de Movimiento, en lugar de activar Blessings of Khorne` }, () => false)) {
            an.destroyed = false; an.models.forEach((m, i) => { if (i === 0) { m.destroyed = false; m.wounds = Math.min(8, m.prof.W); m.mods = m.mods || {}; m.mods.deepStrike = true; m.onBattlefield = false; } });
            an.location = 'reserves'; an.flags.ingressRound1 = true; an.flags.rebornExempt = true; if (!game.units.includes(an)) game.units.push(an);
            await game.notify(`Reborn In Blood: ${an.name} resurge con 8 heridas y entrará con Deep Strike en tu próximo paso de Refuerzos. No se activa ninguna Blessing of Khorne esta ronda.`, p); return; } }
        const used = new Set(); const act = [];
        for (let n = 0; n < maxN; n++) { const opts = [];
          for (const [name, d2, d3] of BL) { if (used.has(name)) continue; for (let v = 1; v <= 6; v++) { const c = dice.filter(x => x === v).length; if (v >= d2 && c >= 2) opts.push({ name, use: [v, v], label: `${name} (doble ${v})` }); if (d3 && v >= d3 && c >= 3) opts.push({ name, use: [v, v, v], label: `${name} (triple ${v})` }); } }
          if (!opts.length) break; const c = await game.ask('selectBlessing', p, { options: opts, dice }, () => null); if (!c || !opts.includes(c)) break;
          used.add(c.name); act.push(c.name); for (const v of c.use) dice.splice(dice.indexOf(v), 1); }
        for (const name of act) for (const u of hold) { if ((game.activeEffects || []).some(e => !e.ended && e.target === u && e.stratagem === 'Blessing of Khorne – ' + name)) continue; const eff = { ops: BL.find(b => b[0] === name)[3].map(o => ({ ...o })), target: u, player: p, stratagem: 'Blessing of Khorne – ' + name, undo: [], duration: 'round', turn: game.turn, round: game.round }; game.activeEffects = game.activeEffects || []; game.activeEffects.push(eff); E.applyOps(game, eff); }
        await game.notify(act.length ? `${label || 'Blessings de Khorne'} activadas hasta el final de la ronda: ${act.join(', ')}.` : 'No activas ninguna Blessing of Khorne; los dados se descartan.', p); };
      game.blessingsRoll = runBlessings;   // Skulls For The Skull Throne!: una tirada extra de Blessings que activa solo una
      game.on('startOfRound', async () => { if (!game.units.some(u => u.owner === p && u.location === 'battlefield' && U.alive(u).length && (factionAb(u, 'Blessings Of Khorne') || u.flags.grantedBlessings))) return; if (!(await game.ask('blessingsRoll', p, {}, () => true))) return; await runBlessings((game.baSlaughter && game.baSlaughter[p]) ? 1 : 2); });
    }
    // HERETIC ASTARTES — Dark Pacts
    // Shadow Legion · Disciples of Be'lakor (v1.7): las unidades SHADOW LEGION UNDIVIDED tienen Dark Pacts aunque la Facción del ejército no sea HERETIC ASTARTES (BE'LAKOR supera automáticamente el test de Liderazgo)
    const shadowDP = /^shadow legion$/i.test(String((game.players[p] || {}).detachment || '').trim());
    if (allHave(game, p, 'HERETIC ASTARTES') || shadowDP) { const A2 = require('./attack');
      const darkPact = async (u, who) => { if (who !== p || u.owner !== p || !(factionAb(u, 'Dark Pacts') || (shadowDP && u.flags.darkPactsGranted)) || u.location !== 'battlefield') return;
        if (!(await game.ask('darkPact', p, { unit: u }, () => false))) return;
        let ldMod = 0; const post = []; for (const f of (game.pactInvokeFns || [])) { const iv = await f(u); if (iv) { ldMod += iv.ldMod || 0; if (iv.post) post.push(iv.post); } }
        const autoPass = shadowDP && u.flags.darkPactsGranted && /^be.?lakor$/i.test(String(u.name)); const d = autoPass ? [0, 0] : [game.dice.d6(), game.dice.d6()]; const r = autoPass ? { roll: 0, success: true } : U.leadershipRoll(u, { twoD6: () => d[0] + d[1] + ldMod }); await game.notify(`Dark Pact de ${u.name}: test de Liderazgo ${r.roll} → ${r.success ? 'superado' : 'fallado'}.`, p);
        if (!r.success) { const mw = game.dice.expr('D3'); await game.notify(`${u.name} sufre ${mw} heridas mortales.`, p); await A2.mortalWoundsA(game.ctx(), u, mw); await game.flushDestroyed(); if (!U.alive(u).length) return; }
        for (const f of post) await f();
        u.flags.pactMade = game.turn + ':' + game.phase; u.flags.pactRoll = r.roll; u.flags.pactOk = !!r.success;
        await game.trigger('darkPactMade', u);
        if (u.flags.darkPactBoth === u.flags.pactMade) { const scB = u.flags.darkPactBothAll === u.flags.pactMade ? 'all' : 'ranged'; const eff2 = { ops: [{ k: 'atk.abil', scope: scB, abil: 'LETHAL HITS' }, { k: 'atk.abil', scope: scB, abil: 'SUSTAINED HITS 1' }], target: u, player: p, stratagem: "Ruination's Bounty", undo: [], duration: 'phase', turn: game.turn }; game.activeEffects = game.activeEffects || []; game.activeEffects.push(eff2); E.applyOps(game, eff2); await game.notify(`Dark Pact: las armas ${scB === 'all' ? '' : 'a distancia '}de ${u.name} ganan [LETHAL HITS] y [SUSTAINED HITS 1].`, p); if (u.flags.pactOk) await game.trigger('pactAbilityGained', u, ['LETHAL HITS', 'SUSTAINED HITS 1']); return; }
        const ab = await game.ask('selectPactAbility', p, { unit: u, options: ['LETHAL HITS', 'SUSTAINED HITS 1'] }, () => 'LETHAL HITS'); const abil = ab === 'SUSTAINED HITS 1' ? 'SUSTAINED HITS 1' : 'LETHAL HITS';
        const eff = { ops: [{ k: 'atk.abil', scope: 'all', abil }], target: u, player: p, stratagem: 'Dark Pact – ' + abil, undo: [], duration: 'phase', turn: game.turn }; game.activeEffects = game.activeEffects || []; game.activeEffects.push(eff); E.applyOps(game, eff);
        await game.notify(`Dark Pact: las armas de ${u.name} ganan [${abil}] hasta el final de la fase.`, p); if (r.success) await game.trigger('pactAbilityGained', u, [abil]); };
      game.on('unitSelectedToShoot', async (g, u, who) => darkPact(u, who)); game.on('unitSelectedToFight', async (g, u, who) => darkPact(u, who));
    }
    // EMPEROR'S CHILDREN — Thrill Seekers: «this unit is eligible to shoot and declare a charge in a turn in which it Advanced or Fell Back, but when doing so: It cannot target a unit it was within Engagement Range of at the start of the turn. It cannot target a unit that was the target of another unit's charge or attack this phase.»
    if (allHave(game, p, "EMPEROR’S CHILDREN") || allHave(game, p, "EMPEROR'S CHILDREN")) {
      const has = u => u.owner === p && factionAb(u, 'Thrill Seekers');
      game.on('startOfBattle', async () => { for (const u of game.units.filter(has)) { const eff = { ops: [{ k: 'unit.elig', do: 'shoot', after: 'advanced' }, { k: 'unit.elig', do: 'shoot', after: 'fellback' }, { k: 'unit.elig', do: 'declare a charge', after: 'advanced' }, { k: 'unit.elig', do: 'declare a charge', after: 'fellback' }], target: u, player: p, stratagem: 'Thrill Seekers', undo: [], duration: 'battle', turn: game.turn }; game.activeEffects = game.activeEffects || []; game.activeEffects.push(eff); E.applyOps(game, eff); } });
      game.on('startOfTurn', async () => { for (const u of game.units.filter(has)) u.flags.erStartOfTurn = new Set(game.engagedWith(u)); });
      (game.targetBans ||= []).push((u, t, kind) => { if (!has(u)) return false; const f = game.tf(u); if (!(f.advanced || f.fellBack)) return false; return (u.flags.erStartOfTurn && u.flags.erStartOfTurn.has(t)) || game.targetedByOthers(u, t); });
    }
    // TYRANIDS — Synapse / Shadow in the Warp (texto con errata)
    if (allHave(game, p, 'TYRANIDS')) {
      const G2 = require('./geom'); const isT = u => U.unitKeywords(u).has('TYRANIDS');
      game.synapseRange = u => { if (!u || u.owner !== p || !isT(u)) return false; if (u.flags && u.flags.alwaysSynapse) return true; if ((game.synapseExt || []).some(f => f(u))) return true; return game.units.some(s => s.owner === p && s.location === 'battlefield' && U.alive(s).some(sm => U.modelKw(sm).includes('SYNAPSE') || U.unitKeywords(s).has('SYNAPSE')) && U.alive(s).some(sm => U.alive(u).some(um => G2.hdist(um, sm) <= 6 + 1e-9))); };
      (game.bsDiceFns ||= []).push(u => (u.owner === p && game.synapseRange(u) ? 3 : 0));
      game.on('startOfBattle', async () => { for (const u of game.units.filter(x => x.owner === p && isT(x))) { const eff = { ops: [{ k: 'atk.mod', scope: 'melee', stat: 's', n: 1, cond: { synapseSelf: true } }], target: u, player: p, stratagem: 'Synapse', undo: [], duration: 'battle', turn: game.turn }; game.activeEffects = game.activeEffects || []; game.activeEffects.push(eff); E.applyOps(game, eff); } });
      let shadowUsed = false;
      game.on('startOfCommand', async (g, who) => { if (shadowUsed) return; const hold = game.units.filter(u => u.owner === p && u.location === 'battlefield' && U.alive(u).length && factionAb(u, 'Shadow In The Warp')); if (!hold.length) return;
        if (!(await game.ask('shadowInTheWarp', p, { phase: 'command', active: who }, () => false))) return; shadowUsed = true;
        await game.notify('Shadow in the Warp: cada unidad enemiga en el campo debe hacer un test de Battle-shock (−1 si está a 6" o menos de una unidad SYNAPSE).', p);
        for (const e of game.units.filter(u => u.owner !== p && u.location === 'battlefield' && U.alive(u).length)) { const near = game.units.some(s => s.owner === p && s.location === 'battlefield' && U.unitKeywords(s).has('SYNAPSE') && U.alive(s).length && game.unitDist(s, e) <= 6 + 1e-9);
          const terror = game.units.some(x => x.owner === p && x.location === 'battlefield' && U.alive(x).length && ((x.sheet && x.sheet.rules && x.sheet.rules.abilities) || []).some(ab => /^psychic terror$/i.test(String(ab.name).trim()))) ? -1 : 0; const xt = (game.baXenoTerror && game.baXenoTerror[p]) ? -1 : 0; const eff = { ops: [{ k: 'sel.battleshock', mod: (near ? -1 : 0) + terror + xt }], target: hold[0], selected: e, ctx: { enemy: e }, player: p, stratagem: 'Shadow in the Warp', undo: [], duration: 'phase', turn: game.turn }; game.activeEffects = game.activeEffects || []; game.activeEffects.push(eff); const was = e.battleShocked; await E.applyAsync(game, eff); if (xt && e.battleShocked && !was) { e.flags.baNoOwTurn = game.turn; await game.notify(`Xeno-Terror: ${e.name} falla el test y no puede hacer Fire Overwatch este turno.`, p); } } });
    }
    // GREY KNIGHTS — Gate of Infinity
    if (allHave(game, p, 'GREY KNIGHTS')) {
      game.on('endOfFight', async (g, who) => { if (who === p) return; const lim = (game.pointsLimit && game.pointsLimit[p]) || 2000, max = lim <= 1000 ? 2 : lim <= 2000 ? 3 : 4;
        let chosen = []; for (let i = 0; i < max; i++) { const opts = game.units.filter(u => u.owner === p && u.location === 'battlefield' && U.alive(u).length && !u.embarkedIn && !chosen.includes(u) && !game.engagedWith(u).length && U.alive(u).every(m => m.unit === u) && factionAb(u, 'Gate Of Infinity')); if (!opts.length) break;
          const c = await game.ask('selectGateUnit', p, { options: opts, left: max - i }, () => null); if (!c || !opts.includes(c)) break; chosen.push(c); }
        (game.gateLast ||= {})[p] = { n: chosen.length, max, round: game.round };
        for (const u of chosen) { u.location = 'reserves'; U.alive(u).forEach(m => { m.onBattlefield = false; }); u.flags.ingressRound1 = true; }
        if (chosen.length) await game.notify(`Gate of Infinity: ${chosen.map(u => u.name).join(', ')} pasan a Strategic Reserves y podrán hacer un ingress move en tu próxima fase de Movimiento (incluso en tu primer turno).`, p); });
    }
    // DARK ANGELS — The Deathwing / The Ravenwing (v1.7): unidades ADEPTUS ASTARTES de un ejército Dark Angels que tienen DEATHWING / RAVENWING
    if (game.units.some(u => u.owner === p && U.unitKeywords(u).has('DARK ANGELS'))) {
      const DW = /^(BLADEGUARD ANCIENT|BLADEGUARD VETERAN SQUAD|STERNGUARD VETERAN SQUAD|VANGUARD VETERAN SQUAD WITH JUMP PACKS|LAND RAIDER|LAND RAIDER CRUSADER|LAND RAIDER REDEEMER|REPULSOR|REPULSOR EXECUTIONER)$/;
      const isDW = u => { const k = U.unitKeywords(u), nm = String(u.name || '').toUpperCase(); if (!k.has('ADEPTUS ASTARTES')) return false; return (k.has('TERMINATOR') && nm !== 'DEATHWATCH TERMINATOR SQUAD') || DW.test(nm) || k.has('DREADNOUGHT'); };
      const isRW = u => { const k = U.unitKeywords(u); return k.has('ADEPTUS ASTARTES') && (k.has('MOUNTED') || (k.has('VEHICLE') && k.has('FLY'))); };
      game.on('startOfBattle', async g => { for (const u of g.units.filter(x => x.owner === p)) { const ops = []; if (isDW(u) && !U.unitKeywords(u).has('DEATHWING')) ops.push({ k: 'unit.addKw', kw: 'DEATHWING' }); if (isRW(u) && !U.unitKeywords(u).has('RAVENWING')) ops.push({ k: 'unit.addKw', kw: 'RAVENWING' });
        if (ops.length) { const eff = { ops, target: u, player: p, stratagem: 'The Deathwing / The Ravenwing', undo: [], duration: 'battle' }; (g.activeEffects ||= []).push(eff); E.applyOps(g, eff); } } });
    }
    // ASTRA MILITARUM — Voice of Command (Orders)
    if (allHave(game, p, 'ASTRA MILITARUM')) {
      const ALL = ['Move! Move! Move!', 'Fix Bayonets!', 'Take Aim!', 'First Rank, Fire! Second Rank, Fire!', 'Take Cover!', 'Duty and Honour!'];
      const OFF = { 'CADIAN CASTELLAN': [2, ['REGIMENT']], 'URSULA CREED': [3, ['REGIMENT']], 'LORD MARSHAL DREIR': [3, ['REGIMENT']], 'LORD SOLAR LEONTUS': [3, ['REGIMENT', 'SQUADRON', 'TITANIC']],
        'COMMISSAR YARRICK': [2, ['REGIMENT', 'SQUADRON', 'TITANIC']], 'COMMISSAR GRAVES': [1, ['REGIMENT', 'SQUADRON'], ['Move! Move! Move!', 'Duty and Honour!', 'Fix Bayonets!'], 12], 'COMMISSAR GRAVES ON FOOT': [1, ['REGIMENT'], ['Move! Move! Move!', 'Duty and Honour!', 'Fix Bayonets!']],
        'COMMISSAR': [1, ['REGIMENT'], ['Duty and Honour!', 'Fix Bayonets!']], 'DEATH RIDER COMMISSAR': [1, ['REGIMENT'], ['Duty and Honour!', 'Fix Bayonets!']],
        'CADIAN COMMAND SQUAD': [1, ['REGIMENT'], null, 24], 'CATACHAN COMMAND SQUAD': [1, ['REGIMENT'], null, 24], 'KRIEG COMMAND SQUAD': [1, ['REGIMENT'], null, 24], 'MILITARUM TEMPESTUS COMMAND SQUAD': [1, ['REGIMENT'], null, 24],
        'LEMAN RUSS COMMANDER': [2, ['SQUADRON'], null, 12], 'ROGAL DORN COMMANDER': [2, ['SQUADRON'], null, 12], "GAUNT'S GHOSTS": [2, ['REGIMENT', "GAUNT'S GHOSTS"]] };
      const ext = () => game.players[p].orderExt || {}; const ALLX = () => ALL.concat(ext().orders || []);
      const OPS = { 'On My Signal': [{ k: 'order.signal' }], 'Move! Move! Move!': [{ k: 'unit.stat', stat: 'M', n: 3 }], 'Fix Bayonets!': [{ k: 'atk.mod', scope: 'melee', stat: 'ws', n: 1 }], 'Take Aim!': [{ k: 'atk.mod', scope: 'ranged', stat: 'bs', n: 1 }],
        'First Rank, Fire! Second Rank, Fire!': [{ k: 'wep.A', scope: 'ranged', has: 'RAPID FIRE', n: 1 }], 'Take Cover!': [{ k: 'order.cover' }], 'Duty and Honour!': [{ k: 'unit.stat', stat: 'Ld', n: -1 }, { k: 'unit.stat', stat: 'OC', n: 1 }] };
      const specOf = u => { const srcs = u.components ? u.components.map(c => c.unit) : [u]; for (const s of srcs) { const sp = OFF[String(s.name).toUpperCase().replace(/’/g, "'")]; if (sp) return { spec: sp, src: s }; } return null; };
      const expireEff = e => { e.duration = 'expired'; (e.undo || []).forEach(f => f()); e.undo = []; };
      const activeOrders = t => (game.activeEffects || []).filter(e => e.target === t && /^Order( \(Warrior Elite\))? – /.test(e.stratagem || '') && e.duration !== 'expired');
      const clear = (t, o) => { const act = activeOrders(t), max = (t.flags && t.flags.maxOrders) || 1;   // Lord Castellan: hasta dos Órdenes distintas a la vez
        if (max <= 1 || o === undefined) { act.forEach(expireEff); return; }
        act.filter(e => / – (.*)$/.exec(e.stratagem || '')[1] === o).forEach(expireEff);   // la misma Orden no se acumula
        let rest = activeOrders(t); while (rest.length >= max) { expireEff(rest[0]); rest = activeOrders(t); } };
      const isAM = (t, m) => { const c = t.components && t.components.find(x => x.models && x.models.includes(m)); return U.unitKeywords(c && c.unit ? c.unit : t).has('ASTRA MILITARUM'); };
      // «Only ASTRA MILITARUM models gain the benefit of an Order issued to their unit.»
      const giveOrder = (t, o, label = 'Order – ', noLink = false) => { if (t.flags && t.flags.independentOps) for (const pe of (game.activeEffects || []).filter(e => e.target === t && !e.ended && e.duration !== 'expired' && /^Order( \(Warrior Elite\))? – /.test(e.stratagem || ''))) { pe.duration = 'expired'; (pe.undo || []).forEach(f => f()); pe.undo = []; }   // Independent Operatives: la nueva Orden sustituye a la anterior
        const eff = { ops: [], target: t, player: p, stratagem: label + o, undo: [], duration: (t.flags && t.flags.independentOps) ? 'battle' : 'nextCommand', turn: game.turn };
        const am = U.alive(t).filter(m => isAM(t, m)), excl = U.alive(t).filter(m => !am.includes(m));
        for (const op of OPS[o]) {
          if (op.k === 'order.cover') { for (const m of am) { const old = m.prof.Sv; if (old != null && old > 3) { m.prof.Sv = Math.max(3, old - 1); eff.undo.push(() => { m.prof.Sv = old; }); } } }
          else if (op.k === 'order.signal') { const prev = t.flags.onMySignal; t.flags.onMySignal = true; eff.undo.push(() => { t.flags.onMySignal = prev; }); }
          else if (op.k === 'unit.stat') { for (const m of am) { const key = op.stat, old = m.prof[key]; if (old == null) continue; m.prof[key] = old + op.n; eff.undo.push(() => { m.prof[key] = old; }); } }
          else eff.ops.push({ ...op, excl: excl.length ? excl : undefined }); }
        game.activeEffects = game.activeEffects || []; game.activeEffects.push(eff); E.applyOps(game, eff);
        if (!noLink) for (const lk of (game.orderLinks || []).filter(l => !l.eff.ended && (l.a === t || l.b === t))) { const other = lk.a === t ? lk.b : lk.a; if (!U.alive(other).length) continue; clear(other, o); giveOrder(other, o, label, true); const ne = activeOrders(other).slice(-1)[0]; if (ne) lk.copies.push(ne); } };   // Coordinated Action: la Orden afecta también a la otra unidad
      const G2 = require('./geom');
      // Cada Orden: «select one eligible friendly unit within 6" of that Officer model»; origin = modelos desde los que se mide (transporte si el OFFICER va embarcado: Mobile Command Vehicle)
      const issue = async (off, s, origin, xopt = {}) => { const [n0, kws0, only, vox] = s.spec; const dcm = !!(off.flags && off.flags.drillCommander) || (off.components || []).some(c => c.unit && c.unit.flags && c.unit.flags.drillCommander); const n = n0 + (ext().extraN || 0) + (dcm ? 1 : 0); /* Drill Commander (Combined Arms, v1.7): +1 Orden y REGIMENT/SQUADRON/TITANIC */ const by = (ext().by || {})[String(off.name).toUpperCase()] || {}; const kws = kws0.concat(ext().kws || [], by.kws || [], dcm ? ['REGIMENT', 'SQUADRON', 'TITANIC'] : []); let rng = vox || 6;
        for (let i = 0; i < n; i++) {
          // Yarrick — Decisive Command (v1.7): «(Once per battle round, per army) When this model issues an Order to a friendly unit, you can use this ability. If you do, that Order is also issued to each eligible unit within 6" of that friendly unit.»
          const dcKey = game.round + ':' + game.turn; const dc = !!(off.flags && off.flags.decisiveCommand) && (game.players[p]._dcRound !== game.round);
          const eligAll = game.units.filter(t => t.owner === p && t.location === 'battlefield' && U.alive(t).length && !t.battleShocked && (((kws.some(k => U.unitKeywords(t).has(k)) || (off.flags && off.flags.baDirectOrders && U.unitKeywords(t).has('ASTRA MILITARUM'))) && U.alive(t).some(m => origin.some(om => G2.hdist(m, om) <= rng + 1e-9))) || (xopt.freeKw && U.unitKeywords(t).has(xopt.freeKw) && U.unitKeywords(t).has('ASTRA MILITARUM') && !U.unitKeywords(t).has('TITANIC'))));
          if (!eligAll.length) break;
          const opts = (only ? only.concat(by.orders || []) : ALLX()); const o = await game.ask('issueOrder', p, { officer: off, options: opts.concat(['(ninguna)']), left: n - i }, () => opts[0]); if (!OPS[o]) break;
          const elig = o === 'On My Signal' ? eligAll.filter(t => U.unitKeywords(t).has('ARMOURED SKIRMISHER')) : eligAll; if (!elig.length) break;
          const t = elig.length === 1 ? elig[0] : await game.ask('selectOrderTarget', p, { officer: off, order: o, options: elig }, () => elig[0]); const tg = elig.includes(t) ? t : elig[0];
          const first = !game._cmdOrders || game._cmdOrders.key !== dcKey || game._cmdOrders.n === 0; if (!game._cmdOrders || game._cmdOrders.key !== dcKey) game._cmdOrders = { key: dcKey, n: 0 };
          clear(tg, o); giveOrder(tg, o); await game.notify(`${off.name} da la Orden «${o}» a ${tg.name} hasta el inicio de tu siguiente fase de Mando.`, p);
          if (o === 'Move! Move! Move!' && by.overTop) {   // Over The Top: cualquier número de unidades INFANTRY REGIMENT elegibles, sin importar la distancia
            const done = [tg]; for (;;) { const more = eligAllKw(kws).filter(x => !done.includes(x) && U.unitKeywords(x).has('INFANTRY') && U.unitKeywords(x).has('REGIMENT')); if (!more.length) break; const none = { id: 'none', name: '— ninguna más —', _none: true };
              const c = await game.ask('selectOrderTarget', p, { officer: off, order: o, options: [...more, none] }, () => none); if (!c || c._none || !more.includes(c)) break; done.push(c); clear(c, o); giveOrder(c, o); await game.notify(`Over The Top: ${off.name} da también «${o}» a ${c.name}, sin importar la distancia.`, p); } }
          if (dc && await game.ask('useUnitAbility', p, { unit: off, ability: 'Decisive Command', text: 'La Orden «' + o + '» también se emite a cada unidad elegible a 6" de ' + tg.name + ' (una vez por ronda de batalla)' }, () => true)) { game.players[p]._dcRound = game.round; for (const x of eligAllKw(kws).filter(x => x !== tg && U.alive(x).some(m => U.alive(tg).some(tm => G2.hdist(m, tm) <= 6 + 1e-9)))) { clear(x, o); giveOrder(x, o); await game.notify(`Decisive Command: ${x.name} (a 6" de ${tg.name}) también recibe la Orden «${o}».`, p); } }
          game._cmdOrders.n++; } };
      const eligAllKw = kws => game.units.filter(t => t.owner === p && t.location === 'battlefield' && U.alive(t).length && !t.battleShocked && kws.some(k => U.unitKeywords(t).has(k)));
      game.issueOrderNow = async (off, n = 1) => { const s = specOf(off); if (!s || off.owner !== p) return false; await issue(off, { ...s, spec: [Math.max(0, n - (ext().extraN || 0)), ...s.spec.slice(1)] }, U.alive(s.src)); return true; };   // «can issue one Order as if it were your Command phase» (Inspired Command / Snap To It)
      const onField = u => u.owner === p && u.location === 'battlefield' && U.alive(u).length;
      game.orderApi = {
        'orders.ext': async (eff, u, op) => { const px = game.players[p]; px.orderExt ||= {}; px.orderExt.by ||= {}; const key = String(u.name).toUpperCase(); const by = px.orderExt.by[key] ||= {}; const old = { kws: by.kws, overTop: by.overTop };
          if (op.kws) by.kws = (by.kws || []).concat(op.kws); if (op.overTop) by.overTop = true; eff.undo.push(() => { by.kws = old.kws; by.overTop = old.overTop; });
          await game.notify(`${eff.stratagem}: ${u.name} ${op.kws ? 'puede emitir Órdenes a unidades REGIMENT y SQUADRON' : 'puede emitir «Move! Move! Move!» a cualquier número de unidades INFANTRY REGIMENT elegibles'} hasta el final de la fase.`, p); },
        'orders.link': async (eff, u, op) => { const T0 = require('./terrain'), env0 = game.env(); const pool = game.units.filter(x => x !== u && x.owner === p && x.location === 'battlefield' && U.alive(x).length && U.unitKeywords(x).has('SQUADRON') && game.unitDist(u, x) <= 6 + 1e-9 && U.alive(x).some(qm => U.alive(u).some(um => T0.visible(um, qm, env0))));
          if (!pool.length) { await game.notify(`${eff.stratagem}: no hay ninguna unidad SQUADRON a 6" y visible.`, p); return; }
          const c = pool.length > 1 ? await game.ask('selectFriendlyUnit', p, { units: pool, reason: eff.stratagem + ' (SQUADRON)' }, () => pool[0]) : pool[0]; const b = pool.includes(c) ? c : pool[0];
          const lk = { a: u, b, eff, copies: [] }; (game.orderLinks ||= []).push(lk); eff.undo.push(() => { game.orderLinks = (game.orderLinks || []).filter(l => l !== lk); lk.copies.forEach(expireEff); lk.copies = []; });
          for (const [from, to] of [[u, b], [b, u]]) for (const e of activeOrders(from)) { const o = / – (.*)$/.exec(e.stratagem || '')[1]; if (OPS[o] && !activeOrders(to).some(x => x.stratagem === e.stratagem)) { clear(to, o); giveOrder(to, o, 'Order – ', true); const ne = activeOrders(to).slice(-1)[0]; if (ne) lk.copies.push(ne); } }
          await game.notify(`${eff.stratagem}: las Órdenes que afecten a ${u.name} afectan también a ${b.name}, y viceversa, hasta el final de la fase.`, p); },
        'orders.coord': async (eff, u) => {   // Coordinated Strike (BA): una Orden que el OFFICER pueda emitir; se emite a TODAS las unidades ASTRA MILITARUM del ejército (sin exigir las palabras clave habituales)
          const s = specOf(u); if (!s) { await game.notify(`${eff.stratagem}: ${u.name} no puede emitir Órdenes.`, p); return; }
          const by0 = (ext().by || {})[String(u.name).toUpperCase()] || {}; const opts = (s.spec[2] ? s.spec[2].concat(by0.orders || []) : ALLX()).filter(o => OPS[o]); if (!opts.length) return;
          const o = opts.length > 1 ? await game.ask('issueOrder', p, { officer: u, options: opts, left: 1 }, () => opts[0]) : opts[0]; if (!OPS[o]) return;
          const tg = game.units.filter(x => x.owner === p && x.location === 'battlefield' && U.alive(x).length && U.unitKeywords(x).has('ASTRA MILITARUM'));
          for (const t of tg) { clear(t, o); giveOrder(t, o); }
          await game.notify(`${eff.stratagem}: la Orden «${o}» se emite a todas las unidades ASTRA MILITARUM (${tg.length}).`, p); },
        'orders.vox': async (eff, u) => { u.flags.voxRelay = true; eff.undo.push(() => { u.flags.voxRelay = false; }); await game.notify(`${eff.stratagem}: ${u.name} puede emitir Órdenes aunque esté embarcada, midiendo desde su TRANSPORT; puede darlas a unidades TRANSPORT ASTRA MILITARUM (excluidas TITANIC) sin importar la distancia.`, p); } };
      game.on('startOfCommand', async (g, who) => { if (who !== p) return; await game.trigger('beforeOrders', p); game._cmdOrders = { key: game.round + ':' + game.turn, n: 0 };
        for (const off of game.units.filter(onField)) { const s = specOf(off); if (!s) continue; await issue(off, s, U.alive(s.src)); }
        // Mobile Command Vehicle: «one OFFICER model embarked within this TRANSPORT can issue Orders even though it is not on the battlefield … measure distances to and from this TRANSPORT.»
        for (const tr of game.units.filter(onField)) { if (!((tr.sheet && tr.sheet.rules && tr.sheet.rules.abilities) || []).some(a => /^mobile command vehicle$/i.test(String(a.name).trim()))) continue;
          const offs = (tr.embarked || []).filter(e => e.owner === p && specOf(e)); if (!offs.length) continue;
          const off = offs.length === 1 ? offs[0] : await game.ask('selectOrderTarget', p, { officer: tr, order: 'Mobile Command Vehicle', options: offs }, () => offs[0]); const o2 = offs.includes(off) ? off : offs[0];
          await issue(o2, specOf(o2), U.alive(tr)); }
        for (const ov of game.units.filter(x => x.owner === p && x.flags.voxRelay && x.embarkedIn && U.alive(x).length && !x.battleShocked)) { const sv = specOf(ov); if (sv && U.alive(ov.embarkedIn).length) await issue(ov, sv, U.alive(ov.embarkedIn), { freeKw: 'TRANSPORT' }); } });   // Vox-Relay
      // «OFFICER models can issue Orders … at the end of a phase in which they disembarked from a TRANSPORT or were set up on the battlefield.»
      const touched = new Map(); const mark = async (g, u) => { touched.set(u, game.phase); };
      game.on('unitSetUp', mark); game.on('unitDisembarked', mark);
      game.on('endOfPhase', async (g, ph, who) => { for (const [u, phz] of [...touched]) { if (phz !== ph) continue; touched.delete(u); if (u.owner !== p || !onField(u)) continue; const s = specOf(u); if (s) await issue(u, s, U.alive(s.src)); } });
      // Kasrkin — Warrior Elite: «Once per battle round, at the start of any phase, you can select one Order to affect this unit until the start of your next Command phase, in addition to any other Orders issued to this unit.»
      const weUsed = new Map();
      for (const ev of ['startOfCommand', 'startOfMovement', 'startOfShooting', 'startOfCharge', 'startOfFight']) game.on(ev, async () => {
        for (const u of game.units.filter(x => onField(x) && ((x.sheet && x.sheet.rules && x.sheet.rules.abilities) || []).some(a => /^warrior elite$/i.test(String(a.name).trim())) && weUsed.get(x) !== game.round)) {
          /* FAQ v1.7: una unidad Kasrkin en battle-shock SÍ puede usar Warrior Elite */ const o = await game.ask('issueOrder', p, { officer: u, options: ALL.concat(['(ninguna)']), left: 1, reason: 'Warrior Elite' }, () => '(ninguna)'); if (!OPS[o]) continue;
          weUsed.set(u, game.round); giveOrder(u, o, 'Order (Warrior Elite) – '); await game.notify(`Warrior Elite: ${u.name} recibe la Orden «${o}» hasta el inicio de tu siguiente fase de Mando.`, p); } });
      // COMMISSAR GRAVES — Mechanised Spearhead: «In your Movement phase, each time a friendly ASTRA MILITARUM REGIMENT unit disembarks from a TRANSPORT that is within 12" of this model, after that unit has been set up, this model can issue 1 Order to that Regiment unit, regardless of how many Orders this model has already issued this turn.»
      game.on('unitDisembarked', async (g, du) => { if (!du || du.owner !== p || game.phase !== 'movement' || game.active !== p || !onField(du) || du.battleShocked) return; if (!U.unitKeywords(du).has('REGIMENT') || !U.unitKeywords(du).has('ASTRA MILITARUM')) return;
        const tr = game.tf(du).disembarkedFrom; if (!tr) return;
        const gv = game.units.filter(x => onField(x) && ((x.sheet && x.sheet.rules && x.sheet.rules.abilities) || []).some(ab => /^mechanised spearhead$/i.test(String(ab.name).trim())) && U.alive(x).some(m => U.alive(tr).some(tm => G2.hdist(m, tm) <= 12 + 1e-9)) && !x.battleShocked); if (!gv.length) return;
        const off = gv[0]; const opts = ALLX(); const o = await game.ask('issueOrder', p, { officer: off, options: opts.concat(['(ninguna)']), left: 1, reason: 'Mechanised Spearhead' }, () => opts[0]); if (!OPS[o]) return;
        clear(du, o); giveOrder(du, o); await game.notify(`Mechanised Spearhead: ${off.name} da la Orden «${o}» a ${du.name} (desembarcó de ${tr.name}) hasta el inicio de tu siguiente fase de Mando.`, p); });
      game.on('battleShockFailed', async (g, u) => { if (u.owner === p) clear(u); });
    }
    // ADEPTUS MECHANICUS — Doctrina Imperatives (texto con errata): «At the start of the battle round, you can select one of the Doctrina Imperatives below. Until the end of the battle round...»
    if (allHave(game, p, 'ADEPTUS MECHANICUS')) {
      const IMP = { 'Protector Imperative': [{ k: 'atk.abil', scope: 'ranged', abil: 'HEAVY' }, { k: 'atk.mod', scope: 'ranged', stat: 'bs', n: 1 }, { k: 'def.mod', scope: 'melee', stat: 'to hit', n: -1, cond: 'blNear' }],
        'Conqueror Imperative': [{ k: 'atk.abil', scope: 'ranged', abil: 'ASSAULT' }, { k: 'atk.mod', scope: 'melee', stat: 'ws', n: 1 }, { k: 'atk.mod', scope: 'all', stat: 'ap', n: 1, cond: { blNearSelf: true } }] };
      game._IMP = IMP;
      game.on('startOfRound', async () => { const us = game.units.filter(u => u.owner === p && u.location === 'battlefield' && U.alive(u).length && factionAb(u, 'Doctrina Imperatives')); if (!us.length) return;
        const c = await game.ask('selectImperative', p, { options: Object.keys(IMP).concat(['(ninguno)']), reason: 'Doctrina Imperatives' }, () => 'Protector Imperative'); if (!IMP[c]) return;
        for (const u of us) { const eff = { ops: IMP[c].map(o => ({ ...o })), target: u, player: p, stratagem: 'Doctrina Imperatives – ' + c, undo: [], duration: 'round', turn: game.turn, round: game.round }; game.activeEffects = game.activeEffects || []; game.activeEffects.push(eff); E.applyOps(game, eff); }
        await game.notify(`Doctrina Imperatives: ${c} activo para tu ejército hasta el final de la ronda de batalla.`, p); });
    }
    // SPACE MARINES — Combat Doctrines / Transhuman Strategist
    if (allHave(game, p, 'ADEPTUS ASTARTES')) {
      const used = new Set(), DOC = { assault: [{ k: 'unit.elig', do: 'declare a charge', after: 'advanced' }], devastator: [{ k: 'atk.abil', scope: 'ranged', abil: 'ASSAULT' }], tactical: [{ k: 'unit.elig', do: 'shoot', after: 'fellback' }, { k: 'unit.elig', do: 'declare a charge', after: 'fellback' }] };
      game.combatDoctrineOps = DOC;   // Masterful Tactician (Azrael) reutiliza las doctrinas
      const holders = () => game.units.filter(u => u.owner === p && u.location !== 'gone' && U.alive(u).length && U.unitKeywords(u).has('ADEPTUS ASTARTES'));
      // Oath of Moment (errata 11ª v1.2): «If your Army Faction is ADEPTUS ASTARTES, at the start of your Command phase, select one unit from your opponent's army. Until the start of your next Command phase, that enemy unit is your Oath of Moment target.»
      game.oathTarget = game.oathTarget || {};
      game.on('startOfCommand', async (g, who) => { if (who !== p) return; const foes = g.units.filter(f => f.owner !== p && f.location === 'battlefield' && !f.embarkedIn && U.alive(f).length);   // FAQ: una unidad embarcada en un TRANSPORT no puede ser objetivo de Oath of Moment («No. See the Embark section»)
        if (!foes.length) { game.oathTarget[p] = null; return; }
        const c = await g.ask('selectEnemyUnit', p, { units: foes, reason: 'Oath of Moment' }, () => foes[0]); const t = foes.includes(c) ? c : foes[0]; game.oathTarget[p] = t;
        // FAQ 11ª (Faction Pack): «You can re-roll the Hit roll» al atacar con modelos con Oath of Moment al objetivo (sustituye a «Wound roll of 1»)
        for (const u of holders()) { const prev = (game.activeEffects || []).filter(e => e.target === u && e.stratagem === 'Oath of Moment'); for (const e of prev) { e.duration = 'expired'; (e.undo || []).forEach(f => f()); e.undo = []; }
          const ops = [{ k: 'atk.rr', scope: 'all', what: 'hit', v: 'all', cond: { oath: true } }];
          // FAQ: detachment de Codex: Space Marines o del Faction Pack y ejército sin unidades de BLACK TEMPLARS/BLOOD ANGELS/DARK ANGELS/DEATHWATCH/SPACE WOLVES → +1 a la tirada de herir también (los detachments de apéndice de capítulo, p. ej. Blade of Ultramar / Spearpoint Task Force, no cuentan)
          const CHAP = ['BLACK TEMPLARS', 'BLOOD ANGELS', 'DARK ANGELS', 'DEATHWATCH', 'SPACE WOLVES'], APP = /blade of ultramar|spearpoint task force/i;
          if (!APP.test((game.players[p].detachments || [game.players[p].detachment || '']).join(' | ')) && !game.units.some(x => x.owner === p && CHAP.some(k => U.unitKeywords(x).has(k)))) ops.push({ k: 'atk.mod', scope: 'all', stat: 'to wound', n: 1, cond: { oath: true } });
          const eff = { ops, target: u, player: p, stratagem: 'Oath of Moment', undo: [], duration: 'nextCommand', turn: game.turn }; game.activeEffects = game.activeEffects || []; game.activeEffects.push(eff); E.applyOps(game, eff); }
        await g.notify(`Oath of Moment: ${t.name} es tu objetivo de Oath of Moment hasta el inicio de tu próxima fase de Mando.`, p); await g.trigger('oathTargetChosen', p); });   // "friendly ADEPTUS ASTARTES units with this ability" (también embarcadas/en reserva)
      // Usos adicionales de doctrina por batalla (Gladius Task Force: una doctrina a elegir; Assault/Devastator/Tactical Brethren: la suya; Blade of Ultramar con MARNEUS CALGAR: cada una)
      const usedN = new Map(); let anyExtra = null;
      const extraSpecific = d => { const dn = (game.players[p].detachments || [game.players[p].detachment || '']).join(' | ').toLowerCase(); let n = 0; if (dn.includes(d + ' brethren') || (d === 'devastator' && dn.includes('forgefathers seekers'))) n++; if (dn.includes('blade of ultramar') && game.units.some(x => x.owner === p && /MARNEUS CALGAR/i.test(x.name || ''))) n++; return n; };
      const extraAny = () => { if (anyExtra == null) { const dn = (game.players[p].detachments || [game.players[p].detachment || '']).join(' | ').toLowerCase(); anyExtra = (dn.includes('gladius task force') || (game.edition === '10e' && dn.includes('spearpoint task force'))) ? 1 : 0; } return anyExtra; };
      const anyOk = d => !/spearpoint task force/i.test((game.players[p].detachments || [game.players[p].detachment || '']).join(' | ')) || /gladius task force/i.test((game.players[p].detachments || [game.players[p].detachment || '']).join(' | ')) || d === 'assault' || d === 'tactical';   // Spearpoint: solo assault o tactical
      const allowed = d => { const n = usedN.get(d) || 0; return n < 1 + extraSpecific(d) || (n < 2 + extraSpecific(d) && extraAny() > 0 && n >= 1 + extraSpecific(d) && anyOk(d)); };
      game.on('startOfCommand', async (g, who) => { if (who !== p) return; const opts = Object.keys(DOC).filter(allowed); if (!opts.length || !holders().length) return;
        const c = await game.ask('selectDoctrine', p, { options: opts.concat(['(ninguna)']), reason: 'Combat Doctrines' }, () => opts[0]); if (!opts.includes(c)) return; { const n = usedN.get(c) || 0; if (n >= 1 + extraSpecific(c)) anyExtra = 0; usedN.set(c, n + 1); } used.add(c);
        for (const u of holders()) { if (u.flags.doctrineLock) continue;   // Wrath of the Doomed: DEATH COMPANY solo puede tener la doctrina assault
          const prev = (game.activeEffects || []).filter(e => e.target === u && e.stratagem === 'Combat Doctrines'); for (const e of prev) { e.duration = 'expired'; (e.undo || []).forEach(f => f()); e.undo = []; }
          const eff = { ops: DOC[c].map(o => ({ ...o })), target: u, player: p, stratagem: 'Combat Doctrines', undo: [], duration: 'nextCommand', turn: game.turn }; game.activeEffects = game.activeEffects || []; game.activeEffects.push(eff); E.applyOps(game, eff);
          const had = u.flags.doctrines; u.flags.doctrines = [c]; eff.undo.push(() => { u.flags.doctrines = had; }); }
        await game.notify(`Combat Doctrines: la doctrina ${c.toUpperCase()} está activa para tus unidades ADEPTUS ASTARTES con esta habilidad hasta el inicio de tu siguiente fase de Mando.`, p); });
      game.on('startOfRound', async () => { const w = game.players[p].warlord; if (!w || w.destroyed) return; const wu = game.players[p].warlordUnit;
        if (!U.unitKeywords(wu).has('ADEPTUS ASTARTES')) return;
        game.players[p].cp += 1; await game.notify('Transhuman Strategist: ganas 1CP (tu WARLORD tiene esta habilidad).', p); });
    }
    // ADEPTA SORORITAS — Righteous Purpose: «In your Command phase, you can select up to 3 ADEPTA SORORITAS units from your army (including units that are embarked within TRANSPORTS), until the start of your next Command phase, those units are Righteous.»
    if (/righteous purpose/i.test((pl.detachments || [pl.detachment || '']).join(' | ')) && allHave(game, p, 'ADEPTA SORORITAS')) {
      game.on('startOfCommand', async (g, who) => { if (who !== p) return;
        const opts = game.units.filter(u => u.owner === p && U.alive(u).length && U.unitKeywords(u).has('ADEPTA SORORITAS')); if (!opts.length) return;
        const pick = (await game.ask('righteousPurpose', p, { options: opts, max: 3 }, () => [])) || [];
        for (const u of pick.slice(0, 3)) addState(game, u, p, 'righteous', 'nextCommand', 'Righteous Purpose');
        if (pick.length) await game.notify('Righteous Purpose: ' + pick.slice(0, 3).map(u => u.name).join(', ') + ' son Righteous hasta el inicio de tu siguiente fase de Mando.', p); });
    }
  });
}
module.exports = { install, addState };
