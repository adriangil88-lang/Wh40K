'use strict';
// Boarding Actions 11e — Army Rules y Detachment Rules de los 57 destacamentos (texto literal en boarding_detachments_11e.json).
// Cada regla se implementa por nombre; las que se expresan como efectos persistentes usan el vocabulario de ops de effects.js.
const U = require('./unit');
const BD = require('./boarding_det');
const D = require('./detrules');
const norm = BD.norm;
const REG = {};   // nombre normalizado → { install(g, p, d) }
const reg = (name, o) => { REG[norm(name)] = o; };
const kw = (u, ...ks) => ks.some(k => U.unitKeywords(u).has(norm(k)));
const allKw = (u, ...ks) => ks.every(k => U.unitKeywords(u).has(norm(k)));
// regla que aplica ops permanentes a las unidades propias que cumplen `sel`
const persistent = (name, sel, ops) => reg(name, { install(g, p) { g.on('startOfBattle', async gg => { for (const u of gg.units.filter(x => x.owner === p && sel(x))) D.mkEff(gg, p, name, u, ops.map(o => ({ ...o })), 'battle'); }); } }) || REG[norm(name)];
const ownerUnits = (g, p) => g.units.filter(u => u.owner === p && u.location !== 'destroyed');

// ---- Lote 1: efectos persistentes ----
persistent('Canticles of the Omnissiah', u => kw(u, 'TECH-PRIEST', 'ELECTRO-PRIESTS'), [{ k: 'unit.advRollBonus', n: 1 }, { k: 'unit.chargeMod', n: 1 }, { k: 'unit.stat', stat: 'Ld', n: -1 }]);   // +1 a la tirada de Battle-shock ≡ Ld−1 (2D6 ≥ Ld)
persistent('Witchsight', u => kw(u, 'THOUSAND SONS'), [{ k: 'atk.abil', scope: 'ranged', abil: 'IGNORES COVER' }]);
persistent('Fervent Devotees', u => kw(u, 'THOUSAND SONS'), [{ k: 'atk.abil', scope: 'melee', abil: 'SUSTAINED HITS 1', cond: { tgtObj: true } }]);
persistent('An Urgent Duty', u => kw(u, 'GREY KNIGHTS'), [{ k: 'unit.advRollBonus', n: 1 }, { k: 'unit.chargeMod', n: 1 }]);
persistent('Relentless Salvoes', u => kw(u, 'ADEPTUS ASTARTES'), [{ k: 'unit.elig', do: 'shoot', after: 'advanced' }, { k: 'unit.elig', do: 'shoot', after: 'fellback' }]);
persistent('Dark Radiance', u => kw(u, 'EMPEROR’S CHILDREN', "EMPEROR'S CHILDREN"), [{ k: 'unit.moveThrough' }]);
persistent('Belligerent Boarders', u => kw(u, 'ORKS') && !kw(u, 'GROTS'), [{ k: 'def.mod', stat: 'to wound', n: -1, cond: 'S>T' }]);
persistent('Half-Glimpsed Shadows', u => kw(u, 'GREAT DEVOURER'), [{ k: 'def.mod', stat: 'to hit', n: -1, scope: 'ranged', minDistAtk: 6 }]);
persistent('Conquest Protocols', u => kw(u, 'NECRONS'), [{ k: 'atk.apCrit', n: 1, cond: { objEither: true } }]);

// ---- Lote 2 ----
persistent('Faolchú’s Last Flight', u => kw(u, 'AELDARI'), [{ k: 'fightOnDeath', roll: 3, meleeOnly: true }]);
persistent('Reap the Tally', u => kw(u, 'WORLD EATERS'), [{ k: 'fightOnDeath', roll: 5, meleeOnly: true, exclKw: 'KHÂRN THE BETRAYER' }]);
const E = () => require('./effects');
const ldTest = async (g, v, label, mod = 0) => { const roll = g.dice.twoD6() + mod, lds = U.alive(v).map(m => m.prof.Ld).filter(x => x != null), ok = lds.some(l => roll >= l); await g.notify(`${label}: ${v.name} test de Liderazgo ${roll} → ${ok ? 'superado' : 'fallado'}.`, v.owner); return ok; };
const hitMinus1 = (g, p, name, v) => D.mkEff(g, v.owner, name, v, [{ k: 'atk.mod', stat: 'to hit', n: -1 }], 'turn');
reg('Overwhelming Magnificence', { install(g, p) { g.on('startOfBattle', async gg => { for (const e of gg.units.filter(x => x.owner !== p)) { const prev = e.flags.ocBonusFn; e.flags.ocBonusFn = m => (prev ? prev(m) : 0) - (gg.engagedWith(e).some(c => c.owner === p && kw(c, 'ADEPTUS CUSTODES') && U.alive(c).length) ? 1 : 0); } }); } });
reg('Terrifying Charge', { install(g, p) { g.on('chargeTargetsSelected', async (gg, cu, targets) => { if (cu.owner !== p || !kw(cu, 'NECRONS')) return; for (const t of targets || []) if (U.alive(t).length && !(await ldTest(gg, t, 'Terrifying Charge'))) { hitMinus1(gg, p, 'Terrifying Charge', t); } }); } });
reg('Blessed Visages', { install(g, p) { g.on('chargeTargetsSelected', async (gg, cu, targets) => { if (cu.owner === p || !(targets || []).some(t => t.owner === p && kw(t, 'GENESTEALER CULTS'))) return; if (!(await ldTest(gg, cu, 'Blessed Visages'))) hitMinus1(gg, p, 'Blessed Visages', cu); }); } });
reg('Focused Ferocity', { install(g, p) { g.on('chargeTargetsSelected', async (gg, cu, targets) => { if (cu.owner !== p || !kw(cu, 'WORLD EATERS')) return; for (const t of targets || []) if (U.alive(t).length) await E().bsTest(gg, t, 'Focused Ferocity'); }); } });
reg('Chastisor Auto-Vox', { install(g, p) { g.on('startOfCommand', async (gg, who) => { if (who === p) return; const G = require('./geom'), done = new Set(); for (const e of gg.units.filter(x => x.owner === who && x.location === 'battlefield' && U.alive(x).length)) {
  if (!gg.units.some(c => c.owner === p && kw(c, 'ADEPTUS ARBITES') && c.location === 'battlefield' && U.alive(c).some(m => U.alive(e).some(t => G.hdist(m, t) <= 3 + 1e-9)))) continue;
  if (e.flags.bsTestedPhase === gg.phaseKey()) continue; e.flags.bsTestedPhase = gg.phaseKey();   // «cannot cause a unit to take two Battle-shock tests in the same phase»
  await E().bsTest(gg, e, 'Chastisor Auto-Vox', U.strengthState(e).belowHalf ? -1 : 0); } }); } });

// ---- Lote 3: elecciones del jugador (popup) ----
const choose = (g, p, opts, reason) => g.ask('selectAbilityMode', p, { options: opts, reason }, () => opts[0]).then(c => opts.includes(c) ? c : opts[0]);
const hasFaction = (u, n) => (((u.sheet && u.sheet.rules && u.sheet.rules.faction) || []).concat((u.sheet && u.sheet.rules && u.sheet.rules.abilities || []).map(a => a.name))).some(a => norm(a && a.name || a) === norm(n));
reg('Overload Machine Spirits', { install(g, p) { g.on('unitSelectedToShoot', async (gg, u, who) => { if (u.owner !== p || !kw(u, 'ADEPTUS MECHANICUS') || !U.alive(u).length) return;
  if ((await choose(gg, p, ['No usar', 'Usar Overload Machine Spirits'], `Overload Machine Spirits: ${u.name}`)) === 'No usar') return;
  D.mkEff(gg, p, 'Overload Machine Spirits', u, [{ k: 'atk.mod', scope: 'ranged', stat: 'ap', n: 1 }, { k: 'atk.abil', scope: 'ranged', abil: 'HAZARDOUS' }], 'phase'); await gg.notify(`Overload Machine Spirits: ${u.name} mejora 1 el AP de sus armas a distancia y estas tienen [HAZARDOUS] hasta el final de la fase.`, p); }); } });
reg('Procedural Elimination', { install(g, p) { g.on('startOfRound', async gg => { const c = await choose(gg, p, ['Ataques cuerpo a cuerpo', 'Ataques a distancia'], 'Procedural Elimination: tipo de ataque (hasta el final de la ronda)'), sc = /cuerpo/.test(c) ? 'melee' : 'ranged';
  for (const u of ownerUnits(gg, p).filter(x => kw(x, 'SKITARII'))) D.mkEff(gg, p, 'Procedural Elimination', u, [{ k: 'atk.rr', scope: sc, what: 'hit', v: 1 }], 'round'); await gg.notify(`Procedural Elimination: las unidades SKITARII repiten las tiradas de impacto de 1 en ataques ${sc === 'melee' ? 'cuerpo a cuerpo' : 'a distancia'} esta ronda.`, p); }); } });
reg('Close-quarters Doctrinas', { install(g, p) { for (const u of ownerUnits(g, p)) if (hasFaction(u, 'Doctrina Imperatives')) { BD.loseAbility(u, 'Doctrina Imperatives'); u.flags.baDoctrinas = true; }   // «replace that ability with this one»
  g.on('startOfRound', async gg => { const c = await choose(gg, p, ['ASSAULT', 'IGNORES COVER', 'PISTOL'], 'Close-quarters Doctrinas: habilidad de arma (hasta el final de la ronda)');
    for (const u of ownerUnits(gg, p).filter(x => x.flags.baDoctrinas)) D.mkEff(gg, p, 'Close-quarters Doctrinas', u, [{ k: 'atk.abil', scope: 'ranged', abil: c }], 'round'); await gg.notify(`Close-quarters Doctrinas: las armas a distancia de tus unidades con Doctrina Imperatives tienen [${c}] esta ronda.`, p); }); } });

// ---- Lote 4 ----
const G = () => require('./geom');
const near = (a, b, d) => U.alive(a).some(m => U.alive(b).some(t => G().hdist(m, t) <= d + 1e-9));
reg('Dark Rewards', { install(g, p) { g.on('darkPactMade', async (gg, u) => { if (u.owner !== p || !kw(u, 'HERETIC ASTARTES') || !(u.flags.pactRoll >= 9)) return; gg.players[p].cp += 1; await gg.notify(`Dark Rewards: el test de Dark Pacts de ${u.name} sacó ${u.flags.pactRoll} (9+); ganas 1 CP.`, p); }); } });
reg('Wraith-Marked', { install(g, p) { g.on('startOfCommand', async (gg, who) => { if (who !== p) return; const objs = (gg.scenario.objectives || []).filter(o => o.controller === p);
  const cand = ownerUnits(gg, p).filter(u => kw(u, 'AELDARI') && u.location === 'battlefield' && U.alive(u).length && gg.objectivesInRange(u).some(o => objs.includes(o))); if (!cand.length) return;
  const c = await gg.ask('selectFriendlyUnit', p, { units: cand, reason: 'Wraith-Marked: unidad AELDARI en alcance de un objetivo que controlas (opcional)' }, () => null); if (!c || !cand.includes(c)) return;
  const ok = await ldTest(gg, c, 'Wraith-Marked', kw(c, 'WRAITH CONSTRUCT') ? -2 : 0); if (ok) for (const o of gg.objectivesInRange(c).filter(o => objs.includes(o))) { o.secured = p; await gg.notify(`Wraith-Marked: el objetivo queda Secured por tu ejército.`, p); } }); } });
reg('Toxic Miasma', { install(g, p) {
  const nearNurgle = (gg, u) => u.owner !== p && ownerUnits(gg, p).some(c => kw(c, 'NURGLE', 'LEGIONES DAEMONICA') && allKw(c, 'NURGLE', 'LEGIONES DAEMONICA') && U.alive(c).length && c.location === 'battlefield' && near(c, u, 3));   // se ignoran Walls y Hatchways cerrados: distancia directa
  g.on('unitSelectedToMove', async (gg, u, type) => { if (!nearNurgle(gg, u)) return; const undo = []; for (const m of u.models) if (typeof m.prof.M === 'number') { const old = m.prof.M; m.prof.M = Math.ceil(old / 2); undo.push(() => { m.prof.M = old; }); }
    if (type === 'advance') { u.flags.advRollBonus = (u.flags.advRollBonus || 0) - 1; undo.push(() => { u.flags.advRollBonus += 1; }); }
    (gg._toxicUndo ||= []).push(...undo); await gg.notify(`Toxic Miasma: ${u.name} tiene la mitad de Movimiento${type === 'advance' ? ' y −1 a la tirada de Advance' : ''} esta fase.`, u.owner); });
  g.on('beforeChargeRoll', async (gg, u) => { if (!nearNurgle(gg, u)) return; u.flags.chargeMod = (u.flags.chargeMod || 0) - 1; (gg._toxicUndo ||= []).push(() => { u.flags.chargeMod += 1; }); });
  g.on('endOfPhase', async gg => { for (const f of gg._toxicUndo || []) f(); gg._toxicUndo = []; }); } });
reg('Sacred Oath', { install(g, p) { let used = false; g.on('oathTargetChosen', async (gg, who) => { if (who !== p || used) return; if ((await choose(gg, p, ['No usar', 'Usar Sacred Oath (1 vez por batalla)'], 'Sacred Oath')) === 'No usar') return; used = true;
  for (const u of ownerUnits(gg, p).filter(x => kw(x, 'ADEPTUS ASTARTES'))) D.mkEff(gg, p, 'Sacred Oath', u, [{ k: 'atk.rr', scope: 'all', what: 'wound', v: 'all', cond: { oath: true } }], 'nextCommand'); await gg.notify('Sacred Oath: repites la tirada de herida contra tu objetivo de Oath of Moment hasta tu próxima fase de Mando.', p); }); } });

// ---- Lote 5 ----
reg('Minor Miracles', { install(g, p) { (g.baMinorMiracles ||= {})[p] = true; } });
reg('Bloody Redemption', { install(g, p) { (g.baBloodyRedemption ||= {})[p] = { turn: -1 }; } });
reg('Relentless Spread', { install(g, p) { g.on('startOfBattle', async gg => { for (const u of ownerUnits(gg, p).filter(x => kw(x, 'DEATH GUARD'))) { let key = null, val = 3; Object.defineProperty(u.flags, 'consolDist', { configurable: true, enumerable: true, get() { const k = gg.turn + ':' + gg.phase; if (gg.phase !== 'fight') return undefined; if (key !== k) { key = k; val = 3 + gg.dice.expr('D3'); } return val; }, set(v) { Object.defineProperty(u.flags, 'consolDist', { value: v, writable: true, configurable: true, enumerable: true }); } }); } }); } });   // D3+3" en lugar de 3" (una tirada por fase y unidad). Pendiente: «mover en cualquier dirección» si no puede terminar en Engagement Range
reg('Unstoppable Swarm', { install(g, p) {   // modelos de unidades TYRANIDS pueden atravesar modelos TYRANIDS amigos; +1 en el roll-off de Hatchways (ver boarding.js baHatchRollBonus)
  g.on('startOfBattle', async gg => { for (const u of ownerUnits(gg, p).filter(x => kw(x, 'TYRANIDS'))) u.flags.baPassModels = (m, o) => o.unit && o.unit.owner === p && kw(o.unit, 'TYRANIDS') && o.unit !== u || false; });
  g.baHatchRollBonus = g.baHatchRollBonus || {}; g.baHatchRollBonus[p] = u => kw(u, 'TYRANIDS') ? 1 : 0; } });
reg('Lithe Killers', { install(g, p) {   // atraviesan cualquier modelo; por cada modelo SLAANESH que atraviesa enemigos: D6, 1-2 → 1 herida mortal a su unidad
  g.on('startOfBattle', async gg => { for (const u of ownerUnits(gg, p).filter(x => allKw(x, 'SLAANESH', 'INFANTRY', 'LEGIONES DAEMONICA'))) u.flags.baPassModels = () => true; });
  g.on('unitMoved', async (gg, u, type) => { if (u.owner !== p || !u.flags.baPassModels || !['normal', 'advance', 'fallback'].includes(type) || !allKw(u, 'SLAANESH', 'INFANTRY', 'LEGIONES DAEMONICA')) return;
    const n = u.flags.baThruEnemy || 0; u.flags.baThruEnemy = 0; let mw = 0, rolls = []; for (let i = 0; i < n; i++) { const r = gg.dice.d6(); rolls.push(r); if (r <= 2) mw++; } if (u.flags.baNoLitheMW) mw = 0;   // Soporific Scent
    if (n) { await gg.notify(`Lithe Killers: ${u.name} atraviesa modelos enemigos con ${n} modelo(s); tiradas ${rolls.join(',')} → ${mw} herida(s) mortal(es).`, p); if (mw) { await require('./attack').mortalWoundsA(gg.ctx(), u, mw); await gg.flushDestroyed(); } } }); } });

// ---- Lote 6 ----
const chain = (u, key, fn, combine) => { const prev = u.flags[key]; u.flags[key] = (...a) => { const x = fn(...a), y = prev ? prev(...a) : null; return combine(x, y); }; };
reg('The Emperor Protects', { install(g, p) { g.on('startOfBattle', async gg => { for (const u of ownerUnits(gg, p).filter(x => kw(x, 'ADEPTA SORORITAS') && !kw(x, 'ARCO-FLAGELLANTS', 'REPENTIA SQUAD'))) chain(u, 'invFn', () => {
  if (!(gg.inObjectiveRange && gg.inObjectiveRange(u))) return null; const inOwnShoot = gg.phase === 'shooting' && gg.active === p; return (inOwnShoot ? u.flags.baSSPrev : u.flags.baSSCur) ? 3 : 4; }, (x, y) => x == null ? y : y == null ? x : Math.min(x, y)); }); } });   // 4+ invulnerable en alcance de objetivo; 3+ si hizo Secure Site en su Shooting phase anterior
reg('Determined Defence', { install(g, p) { g.on('startOfBattle', async gg => { for (const u of ownerUnits(gg, p).filter(x => kw(x, 'GUARDIANS', 'DIRE AVENGERS'))) chain(u, 'svBonusFn', () => (gg.inObjectiveRange && gg.inObjectiveRange(u)) ? 1 : 0, (x, y) => x + (y || 0)); }); } });
reg('Eye of the Prognosticars', { install(g, p) { for (const u of ownerUnits(g, p)) if (hasFaction(u, 'Teleport Assault')) { BD.loseAbility(u, 'Teleport Assault'); u.flags.baEyeProg = true; }
  g.on('stratagemUsed', async (gg, def, player, target) => { if (player !== p || !target || !target.flags || !target.flags.baEyeProg) return; const inObj = (gg.scenario.objectives || []).some(o => o.controller === p && gg.objectivesInRange(target).includes(o)); const r = gg.dice.d6(), t = r + (inObj ? 1 : 0);
    await gg.notify(`Eye of the Prognosticars: ${target.name} sacó ${r}${inObj ? ' +1' : ''} = ${t}${t >= 5 ? '; ganas 1 CP' : ''}.`, p); if (t >= 5) gg.players[p].cp += 1; }); } });

// ---- Lote 7: Overwatch ----
reg('Focused Response', { install(g, p) { g.on('startOfBattle', async gg => { for (const u of ownerUnits(gg, p).filter(x => kw(x, 'ADEPTUS ASTARTES'))) { u.flags.baOwHit5 = true; D.mkEff(gg, p, 'Focused Response', u, [{ k: 'def.mod', stat: 'to hit', n: -1, fn: () => !!u.flags.setToDefend }], 'battle'); } }); } });
reg('Methodical Conquest', { install(g, p) { g.on('startOfBattle', async gg => { for (const u of ownerUnits(gg, p).filter(x => kw(x, 'THOUSAND SONS'))) u.flags.baOwHit5 = true; });
  const prev = g.baTMDual; g.baTMDual = (u, who) => (prev && prev(u, who)) || (who === p && u.owner === p && kw(u, 'SCARAB OCCULT TERMINATORS')); } });   // SCARAB OCCULT TERMINATORS: Set Overwatch en el mismo turno que Secure Site
reg('Guerrilla Ambushers', { install(g, p) { const prev = g.baOverwatchBlocked; g.baOverwatchBlocked = async (w, target, opp) => { let blocked = prev ? await prev(w, target, opp) : false;
  if (w.owner !== p && !blocked) { if (w.flags.baNoOwKroot === g.turn) blocked = kw(target, 'KROOT') && target.owner === p; else { const r = g.dice.d6(); await g.notify(`Guerrilla Ambushers: ${w.name} selecciona Overwatch; tirada ${r}${r >= 4 ? ': no puede hacer ataques de Overwatch contra KROOT este turno' : ''}.`, p); if (r >= 4) { w.flags.baNoOwKroot = g.turn; blocked = kw(target, 'KROOT') && target.owner === p; } } }
  return blocked; }; } });

// ---- Lote 8: Drukhari (Pain tokens) y Seers' Guidance ----
const pain = (g, p, n, why) => { const pl = g.players[p]; pl.res = pl.res || {}; pl.res.PAIN = (pl.res.PAIN || 0) + n; return g.notify(`${why}: ${n > 0 ? 'ganas' : 'gastas'} ${Math.abs(n)} Pain token (reserva: ${pl.res.PAIN}).`, p); };
const killerOf = dead => { const mm = dead.models.find(m => m.killedByAtk && m.killedByAtk.attackerUnit); return mm ? mm.killedByAtk : null; };
reg('Feast of Pain', { install(g, p) { g.on('startOfBattle', async gg => { await pain(gg, p, 1, 'Feast of Pain'); }); } });
reg('Commorrite Rivalries', { install(g, p) {
  g.on('unitDestroyed', async (gg, dead) => { const k = killerOf(dead); if (!k || dead.owner === p || !k.attackerUnit || k.attackerUnit.owner !== p || !U.unitKeywords(dead).has('CHARACTER')) return; const m = k.attackerModel; if (m && U.modelKw(m).includes('CHARACTER') && U.modelKw(m).includes('DRUKHARI')) await pain(gg, p, 1, 'Commorrite Rivalries'); });
  (g.stratDiscountFns ||= []).push(async (player, def, target) => { if (player !== p || !/^battlefield command$/i.test(def.name) || !((g.players[p].res || {}).PAIN > 0) || !(def.cp > 0)) return 0; const c = await choose(g, p, ['No gastar', 'Gastar 1 Pain token: Battlefield Command cuesta 1CP menos'], 'Commorrite Rivalries'); if (c === 'No gastar') return 0; await pain(g, p, -1, 'Commorrite Rivalries'); return -1; }); } });
reg('Raid and Pillage', { install(g, p) { let snap = new Map();
  g.on('startOfPhase', async gg => { snap = new Map(); for (const u of gg.units.filter(x => x.owner !== p && U.alive(x).length && x.location === 'battlefield')) snap.set(u, gg.objectivesInRange(u).some(o => o.controller === 1 - p || (o.controller === u.owner))); });
  g.on('unitDestroyed', async (gg, dead) => { const k = killerOf(dead); if (!k || dead.owner === p || !k.attackerUnit || k.attackerUnit.owner !== p || !kw(k.attackerUnit, 'DRUKHARI') || !snap.get(dead)) return; await pain(gg, p, 1, 'Raid and Pillage'); });
  g.on('startOfCommand', async (gg, who) => { if (who !== p || !((gg.players[p].res || {}).PAIN > 0)) return; const objs = (gg.scenario.objectives || []).filter(o => o.controller === p && ownerUnits(gg, p).some(u => kw(u, 'KABAL') && U.alive(u).length && u.location === 'battlefield' && gg.objectivesInRange(u).includes(o))); if (!objs.length) return;
    const c = await choose(gg, p, ['No usar', ...objs.map((o, i) => `Asegurar objetivo ${o.name || i + 1} (gasta 1 Pain token)`)], 'Raid and Pillage'); const i = objs.length ? ['No usar', ...objs].indexOf(objs.find((o, j) => c === `Asegurar objetivo ${o.name || j + 1} (gasta 1 Pain token)`)) : -1; if (c === 'No usar' || i < 1) return;
    await pain(gg, p, -1, 'Raid and Pillage'); objs[i - 1].secured = p; await gg.notify('Raid and Pillage: el objetivo queda Secured por tu ejército.', p); }); } });
reg('Appetite for Adulation', { install(g, p) { let n = 0, key = null;
  g.on('unitDestroyed', async (gg, dead) => { if (gg.phase !== 'fight' || dead.owner === p) return; const k = killerOf(dead); if (!k || !k.attackerUnit || k.attackerUnit.owner !== p || !kw(k.attackerUnit, 'DRUKHARI')) return; const kk = gg.turn + ':' + gg.phase; if (key !== kk) { key = kk; n = 0; } n++; if (n === 2) await pain(gg, p, 1, 'Appetite for Adulation'); });
  g.on('unitEmpowered', async (gg, u) => { if (u.owner !== p || !kw(u, 'WYCH CULT') || gg.phase !== 'fight') return; D.mkEff(gg, p, 'Appetite for Adulation', u, [{ k: 'atk.abil', scope: 'melee', abil: 'ANTI-INFANTRY 4+' }], 'phase'); await gg.notify(`Appetite for Adulation: ${u.name} tiene [ANTI-INFANTRY 4+] en melé hasta el final de la fase.`, p); }); } });
reg('Seers’ Guidance', { install(g, p) { for (const u of ownerUnits(g, p)) if (hasFaction(u, 'Strands of Fate')) { BD.loseAbility(u, 'Strands of Fate'); u.flags.baSeers = true; }
  (g.stratDiscountFns ||= []).push(async (player, def, target) => { if (player !== p || !/^command re-roll$/i.test(def.name) || !target || !target.flags || !target.flags.baSeers) return 0; const k = 'seers:' + p + ':' + g.round; if ((g._abilUsed || new Set()).has(k)) return 0; (g._abilUsed ||= new Set()).add(k); await g.notify('Seers’ Guidance: Command Re-roll cuesta 0CP (1 vez por ronda).', p); return -(def.cp || 1); }); } });

// ---- Lote 9: Contagion, Retribution ----
reg('Slow Decay', { install(g, p) { (g.baSlowDecay ||= {})[p] = true; } });   // Contagion Range 1"/3"/6" (los Walls y Hatchways cerrados no se tienen en cuenta: distancia directa)
reg('Sevenfold Offerings', { install(g, p) { const upd = async gg => { const dead = gg.units.filter(u => u.owner !== p).reduce((n, u) => n + u.models.filter(m => m.destroyed).length, 0); (gg._baSevenBonus ||= {})[p] = 2 * Math.floor(dead / 7); };   // el aumento se aplica tras terminar los ataques, no durante ellos
  for (const ev of ['startOfPhase', 'afterShooting', 'afterFight']) g.on(ev, upd); } });
reg('Retribution Protocols', { install(g, p) { const marked = new Set();
  g.on('modelDestroyed', async (gg, m) => { const u = m && m.unit; if (!u || u.owner !== p || !U.modelKw(m).includes('CRYPTEK')) return; const k = m.killedByAtk && m.killedByAtk.attackerUnit; if (k && k.owner !== p) { marked.add(k); await gg.notify(`Retribution Protocols: tus NECRONS pueden repetir la tirada de impacto contra ${k.name} hasta el final de la batalla.`, p); } });
  g.on('startOfBattle', async gg => { for (const u of ownerUnits(gg, p).filter(x => kw(x, 'NECRONS'))) D.mkEff(gg, p, 'Retribution Protocols', u, [{ k: 'atk.rr', scope: 'all', what: 'hit', v: 'all', cond: { fn: (g3, a, m, t) => marked.has(t) } }], 'battle'); }); } });

// ---- Lote 10 ----
reg('Xeno-Terror', { install(g, p) { (g.baXenoTerror ||= {})[p] = true; } });   // −1 al test de Shadow in the Warp (armyrules.js); el que falla no puede hacer Fire Overwatch ese turno (boarding.js)
reg('Get Down!', { install(g, p) {
  g.on('unitSelectedToShoot', async (gg, u, who) => { if (who !== p || u.owner !== p || !kw(u, 'ASTRA MILITARUM')) return;
    const cand = ownerUnits(gg, p).filter(c => c !== u && c.location === 'battlefield' && U.alive(c).length && kw(c, 'ASTRA MILITARUM') && !kw(c, 'OGRYN'));
    if (!cand.length) return; const f = await gg.ask('selectFriendlyUnit', p, { units: cand, reason: 'Get Down!: unidad ASTRA MILITARUM amiga a ignorar para la visibilidad (opcional)' }, () => null); if (!f || !cand.includes(f)) return;
    (gg.baIgnoreVisFns ||= []).push((A, c) => !!A.unit && A.unit === u && c.unit === f); gg._baGetDown = true; await gg.notify(`Get Down!: ${u.name} ignora los modelos de ${f.name} para determinar la visibilidad hasta el final de la fase.`, p); });
  g.on('endOfPhase', async gg => { if (gg._baGetDown) { gg._baGetDown = false; gg.baIgnoreVisFns = (gg.baIgnoreVisFns || []).filter(f => f._keep); } }); } });
reg('Twisting Fate', { install(g, p) {
  for (const u of ownerUnits(g, p)) if (hasFaction(u, 'Cabal of Sorcerers')) BD.loseAbility(u, 'Cabal of Sorcerers');
  g.on('stratagemUsed', async (gg, def, player, target, ctx) => { if (!ctx || !(ctx.cpPaid >= 1)) return;
    const mine = (gg.scenario.objectives || []).filter(o => o.controller === p).length + ((gg.baExtraObjFns && gg.baExtraObjFns[p] || []).filter(f => f()).length), theirs = (gg.scenario.objectives || []).filter(o => o.controller === 1 - p).length;
    const asc = ownerUnits(gg, p).some(u => kw(u, 'THOUSAND SONS') && u.location === 'battlefield' && U.alive(u).some(m => U.modelKw(m).includes('PSYKER'))) && mine >= theirs;
    const r = gg.dice.d6(), t = r + (asc ? 1 : 0);
    await gg.notify(`Twisting Fate: D6 = ${r}${asc ? ' +1 (Ascendance)' : ''} = ${t}${t <= 2 ? ' → el oponente de Thousand Sons gana 1PC' : t >= 6 ? ' → Thousand Sons gana 1PC' : ''}.`, p);
    if (t <= 2) gg.players[1 - p].cp = (gg.players[1 - p].cp || 0) + 1; else if (t >= 6) gg.players[p].cp = (gg.players[p].cp || 0) + 1; }); } });
reg('Comin’ Through', { install(g, p) { g.on('startOfBattle', async gg => { for (const u of ownerUnits(gg, p).filter(x => kw(x, 'ORKS')))
  D.mkEff(gg, p, 'Comin’ Through', u, [{ k: 'unit.mtm', types: ['normal', 'advance', 'fallback'], models: true, enemyOnly: false, excl: [], terrain: false, ltT: true, autoDesp: true, merge: true }], 'battle'); }); } });   // Desperate Escape automático + atravesar modelos con Resistencia inferior
reg('Void Combat Discipline', { install(g, p) { g.players[p].voidCombat = true;
  g.baIgnoreVisFns = g.baIgnoreVisFns || []; const f = (A, c) => !!A.unit && A.unit.owner === p && A.unit.flags.baVCD && c.unit === A.unit && c !== A; f._keep = true; g.baIgnoreVisFns.push(f);
  g.on('startOfBattle', async gg => { for (const u of ownerUnits(gg, p).filter(x => kw(x, 'T’AU EMPIRE', "T'AU EMPIRE"))) { u.flags.baVCD = true; u.flags.baTMAdv = ['Set Overwatch']; u.flags.baTMFB = ['Set Overwatch']; } }); } });
reg('Markerlight Precision', { install() { /* implementada en detrules.js (COMBINE «Starfire Cadre») */ } });
reg('Unnatural Energies', { install(g, p) { g.on('startOfBattle', async gg => { for (const u of ownerUnits(gg, p).filter(x => kw(x, 'LEGIONES DAEMONICA'))) { u.flags.baTMAdv = ['Secure Site', 'Set to Defend', 'Set Overwatch']; u.flags.baTMFB = ['Secure Site', 'Set to Defend', 'Set Overwatch']; } }); } });
reg('Musk of Torpidity', { install(g, p) { for (const u of ownerUnits(g, p)) if (hasFaction(u, 'Thrill Seekers')) { BD.loseAbility(u, 'Thrill Seekers'); u.flags.baTMFB = ['Secure Site', 'Set to Defend', 'Set Overwatch'];
  g.on('startOfBattle', async gg => D.mkEff(gg, p, 'Musk of Torpidity', u, [{ k: 'unit.elig', do: 'shoot and declare a charge', after: 'fellback' }], 'battle')); } } });
reg('Dark Purpose', { install(g, p) { g.on('startOfBattle', async gg => { for (const u of ownerUnits(gg, p).filter(x => kw(x, 'HERETIC ASTARTES'))) u.flags.baDarkPurpose = true; }); } });

// ---- Lote 11 ----
reg('The Forsaken', { install(g, p) { const had = new Set(); g.on('startOfBattle', async gg => { for (const u of ownerUnits(gg, p)) if (hasFaction(u, 'Dark Pacts')) had.add(u); });
  g.on('darkPactMade', async (gg, u) => { if (!had.has(u) || u.flags.pactOk) return; BD.loseAbility(u, 'Dark Pacts'); had.delete(u); await gg.notify(`The Forsaken: ${u.name} falla el test de Dark Pacts y queda Forsaken: pierde Dark Pacts hasta el final de la batalla.`, p); }); } });
reg('Inescapable Corruption', { install(g, p) { const prev = g.baTMGate;
  g.baTMGate = async (u, who) => { if (prev && !(await prev(u, who))) return false; if (who === p) return true; const rf = g.contagionFns && g.contagionFns[p]; if (!rf) return true;
    const G2 = require('./geom'), inR = ownerUnits(g, p).some(c => kw(c, 'DEATH GUARD') && c.location === 'battlefield' && U.alive(c).some(m => U.alive(u).some(t => G2.hdist(m, t) <= rf(m) + 1e-9))); if (!inR) return true;
    const ok = await ldTest(g, u, 'Inescapable Corruption'); if (!ok) await g.notify(`Inescapable Corruption: la maniobra táctica de ${u.name} no tiene efecto (sigue siendo elegible para disparar y cargar).`, p); return ok; };
  g.on('startOfCommand', async (gg, who) => { if (who !== p) return; gg.updateObjectives(); const rf = gg.contagionFns && gg.contagionFns[p]; if (!rf) return; const G2 = require('./geom');
    for (const o of gg.scenario.objectives || []) { if (o.secured !== 1 - p) continue; const inR = ownerUnits(gg, p).some(c => kw(c, 'DEATH GUARD') && c.location === 'battlefield' && U.alive(c).some(m => G2.hdist(m, o) <= rf(m) + (o.r || 0) + 1e-9)); if (!inR) continue;
      const r = gg.dice.d6(); await gg.notify(`Inescapable Corruption: objetivo ${o.name || o.id} D6 = ${r}${r >= 5 ? ' → deja de estar Secured por el oponente' : ''}.`, p); if (r >= 5) o.secured = null; } }); } });
reg('Imperial Insights', { install(g, p) { for (const u of ownerUnits(g, p)) if (hasFaction(u, 'Assigned Agents')) { BD.loseAbility(u, 'Assigned Agents'); u.flags.baImperialInsights = true; } } });

reg('Priority Quarry', { install(g, p) { const q = new Set();
  g.on('startOfRound', async gg => { if (gg.round !== 1 || q.size) return; const en = gg.units.filter(u => u.owner !== p && u.location !== 'destroyed' && U.alive(u).length);
    const isWl = x => gg.players[x.owner].warlordUnit === x || U.alive(x).some(y => y.warlord) || !!x.warlord || U.unitHas(x, 'WARLORD'); const wls = en.filter(isWl);
    if (wls.length) { const w = wls.length > 1 ? await gg.ask('selectEnemyUnit', p, { units: wls, reason: 'Priority Quarry: el WARLORD enemigo (obligatorio)' }, () => wls[0]) : wls[0]; q.add(wls.includes(w) ? w : wls[0]); }
    const rest = en.filter(x => !q.has(x)); if (rest.length) { const c = await gg.ask('selectEnemyUnit', p, { units: rest, reason: 'Priority Quarry: segunda presa (opcional)' }, () => null); if (c && rest.includes(c)) q.add(c); }
    for (const u of ownerUnits(gg, p).filter(x => kw(x, 'ANATHEMA PSYKANA'))) { u.flags.baQuarrySet = q; D.mkEff(gg, p, 'Priority Quarry', u, [{ k: 'atk.rr', scope: 'all', what: 'hit', v: 1, cond: { fn: (g3, a, m, t) => q.has(t) } }], 'battle'); }
    await gg.notify(`Priority Quarry: presas de J${p + 1}: ${[...q].map(x => x.name).join(', ')}.`, p); }); } });

// ---- Lote 12 ----
reg('Void WAAAGH!', { install(g, p) { let used = false, active = -1;
  g.on('startOfBattle', async gg => { for (const u of ownerUnits(gg, p).filter(x => hasFaction(x, 'Waaagh!'))) chain(u, 'invFn', () => active === gg.round ? 5 : null, (x, y) => x == null ? y : y == null ? x : Math.min(x, y)); });
  g.on('startOfRound', async gg => { if (used) return; const mine = ownerUnits(gg, p).filter(x => hasFaction(x, 'Waaagh!') && x.location === 'battlefield' && U.alive(x).length); if (!mine.length) return;
    if ((await choose(gg, p, ['No usar', 'Llamar un Void Waaagh! (una vez por batalla)'], 'Void WAAAGH!')) === 'No usar') return; used = true; active = gg.round;
    for (const u of mine) D.mkEff(gg, p, 'Void WAAAGH!', u, [{ k: 'atk.mod', scope: 'melee', stat: 's', n: 1 }, { k: 'atk.mod', scope: 'melee', stat: 'a', n: 1 }, { k: 'unit.flag', flag: 'riledUp' }], 'round');
    await gg.notify('Void WAAAGH!: hasta el inicio de la siguiente ronda, +1 a Fuerza y Ataques en melé, salvación invulnerable 5+ y cuenta como Waaagh!.', p); }); } });
reg('Soul Hunters', { install(g, p) { for (const u of ownerUnits(g, p)) if (hasFaction(u, 'Shadow of Chaos')) { BD.loseAbility(u, 'Shadow of Chaos'); const hunted = e => e.owner !== p && e.location === 'battlefield' && near(u, e, 7); u.flags.baHuntFn = hunted;
  g.on('startOfBattle', async gg => D.mkEff(gg, p, 'Soul Hunters', u, [{ k: 'atk.abil', scope: 'ranged', abil: 'IGNORES COVER', cond: { fn: (g3, a, m, t) => !!t && hunted(t) } }], 'battle')); } } });
reg('Arcanoscientific Expertise', { install(g, p) { const OPTS = ['Hyperlocation Stutter', 'Transharmonic Disruption', 'Quantum Interface']; const sel = new Map();
  const aura = (u, name) => ownerUnits(g, p).some(c => kw(c, 'CRYPTEK') && sel.get(c) === name && c.location === 'battlefield' && U.alive(c).length && (c === u || near(c, u, 6)));
  g.on('startOfCommand', async (gg, who) => { if (who !== p) return; for (const c of ownerUnits(gg, p).filter(x => kw(x, 'CRYPTEK') && x.location === 'battlefield' && U.alive(x).length)) { const o = await choose(gg, p, OPTS, `Arcanoscientific Expertise: habilidad para ${c.name}`); sel.set(c, o); await gg.notify(`Arcanoscientific Expertise: ${c.name} tiene ${o} hasta tu próxima fase de Mando.`, p); } });
  g.on('startOfBattle', async gg => { for (const u of ownerUnits(gg, p).filter(x => kw(x, 'NECRONS'))) {
    D.mkEff(gg, p, 'Transharmonic Disruption', u, [{ k: 'atk.mod', scope: 'all', stat: 's', n: 1, cond: { fn: (g3, a) => a === u && aura(u, 'Transharmonic Disruption') } }], 'battle');
    chain(u, 'invFn', () => aura(u, 'Quantum Interface') ? 5 : null, (x, y) => x == null ? y : y == null ? x : Math.min(x, y)); } });
  g.on('unitSelectedToMove', async (gg, u, type) => { if (u.owner !== p || type !== 'advance' || !aura(u, 'Hyperlocation Stutter')) return; u.flags.advRollBonus = (u.flags.advRollBonus || 0) + 2; (gg._arcUndo ||= []).push(() => { u.flags.advRollBonus -= 2; }); await gg.notify(`Hyperlocation Stutter: +2 a la tirada de Advance de ${u.name}.`, p); });
  g.on('endOfPhase', async gg => { for (const f of gg._arcUndo || []) f(); gg._arcUndo = []; }); } });
reg('Harassing Fire', { install(g, p) { g.on('endOfPhase', async (gg, ph, who) => { if (ph !== 'shooting' || who !== p) return;
  const cand = ownerUnits(gg, p).filter(u => kw(u, 'GENESTEALER CULTS') && u.location === 'battlefield' && U.alive(u).length && !gg.engaged(u)); if (!cand.length) return;
  const u = await gg.ask('selectFriendlyUnit', p, { units: cand, reason: 'Harassing Fire: unidad GENESTEALER CULTS para operar un Hatchway abierto y mover 3" (opcional)' }, () => null); if (!u || !cand.includes(u)) return;
  const hs = gg.hatchesNear ? gg.hatchesNear(u, 1).filter(h => h.open) : []; if (hs.length) await gg.operateHatchway(u, p, hs[0]);
  const f0 = gg.tf(u), keep = { moved: f0.moved, advanced: f0.advanced, fellBack: f0.fellBack };
  await gg.runMove(u, p, 'normal', { maxFor: () => 3, passMVEnemies: true, after: () => (gg.engagedNoAir && gg.engagedNoAir(u).length) ? 'Tras mover, la unidad debe estar sin enganchar' : null }, { mode: 'normal', skies: false }); Object.assign(gg.tf(u), keep); gg.tf(u).noCharge = true; }); } });

// ---- Lote 13 ----
reg('Slaughterers’ Glory', { install(g, p) { (g.baSlaughter ||= {})[p] = true; } });   // Blessings of Khorne: 4D6 y solo una Blessing por ronda (armyrules.js)
reg('Direct Orders', { install(g, p) { g.on('startOfBattle', async gg => { for (const u of ownerUnits(gg, p).filter(x => hasFaction(x, 'Voice of Command'))) u.flags.baDirectOrders = true; }); } });
reg('Synaptic Web', { install(g, p) { /* Synapse Range se mide con distancia directa: Walls y Hatchways cerrados no influyen (armyrules.js synapseRange) */ } });
reg('Priority Predation', { install(g, p) { const eng = new Map();
  g.on('unitSelectedToMove', async (gg, u, type) => { if (type !== 'fallback' || u.owner === p) return; eng.set(u, ownerUnits(gg, p).filter(t => kw(t, 'TYRANIDS') && gg.engagedWith(t).includes(u))); });
  g.on('unitFellBack', async (gg, u) => { const list = eng.get(u); eng.delete(u); if (!list || u.owner === p) return;
    for (const t of list) { if (!U.alive(t).length || t.location !== 'battlefield' || gg.engagedWith(t).length) continue;
      if (!(await choose(gg, p, ['No mover', 'Mover 3"'], `Priority Predation: ${t.name} puede hacer un movimiento Normal de hasta 3"`)).startsWith('Mover')) continue;
      const f0 = gg.tf(t), keep = { moved: f0.moved, advanced: f0.advanced, fellBack: f0.fellBack };
      await gg.runMove(t, p, 'normal', { maxFor: () => 3, passMVEnemies: true, after: () => (gg.engagedNoAir && gg.engagedNoAir(t).length) ? 'Tras mover, la unidad debe estar sin enganchar' : null }, { mode: 'normal', skies: false }); Object.assign(gg.tf(t), keep); } }); } });

const hatchStrike = (name, selKw, abil) => reg(name, { install(g, p) { g.on('unitSelectedToShoot', async (gg, u, who) => { if (who !== p || u.owner !== p || !selKw(u) || !gg.hatchesNear) return;
  const hs = gg.hatchesNear(u, 1).filter(h => h.open && gg.hatchSameSide(u, h)); if (!hs.length) return; const en = [...new Set(hs.flatMap(h => gg.hatchOppositeEnemies(u, h)))]; if (!en.length) return;
  const t = await gg.ask('selectEnemyUnit', p, { units: en, reason: `${name}: unidad enemiga al otro lado del Hatchway (las armas a distancia ganan [${abil}] contra ella)` }, () => en[0]); const tg = en.includes(t) ? t : en[0];
  D.mkEff(gg, p, name, u, [{ k: 'atk.abil', scope: 'ranged', abil, cond: { fn: (g3, a, m, tt) => tt === tg } }], 'phase'); await gg.notify(`${name}: las armas a distancia de ${u.name} tienen [${abil}] contra ${tg.name} hasta el final de la fase.`, p); }); } });
hatchStrike('Purge-Sweep Protocols', u => kw(u, 'MILITARUM TEMPESTUS'), 'LETHAL HITS');
hatchStrike('Drive Home the Blade', u => kw(u, 'ADEPTUS ASTARTES'), 'SUSTAINED HITS 1');

reg('Brutal Entrance', { install(g, p) { (g.baChargeModFns ||= []).push((u, ts) => { const hh = u.owner === p && u.flags.baBrutal && u.flags.baBrutal.turn === g.turn ? u.flags.baBrutal.h : null; return hh && (ts || []).length && ts.every(t => g.hatchOppositeEnemies(u, hh).includes(t)) ? 1 : 0; });
  g.on('hatchwayOpened', async (gg, u, h, who) => { if (u.owner !== p || !allKw(u, 'KHORNE', 'LEGIONES DAEMONICA')) return; h.noClose = true; u.flags.baBrutal = { turn: gg.turn, h }; await gg.notify(`Brutal Entrance: el Hatchway abierto por ${u.name} no podrá cerrarse el resto de la batalla.`, p); }); } });
reg('Units from your army with the Oath of Moment ability retain that ability.', { install() { /* «retain»: sin cambios (la habilidad base de Oath of Moment se mantiene) */ } });
reg('Fanatical Onslaught', { install(g, p) { const before = new Map(), rushed = new Set();
  g.on('startOfTurn', async () => rushed.clear());
  g.on('unitSelectedToShoot', async (gg, u, who) => { if (u.owner === p || gg.phase !== 'shooting') return; before.clear(); for (const t of ownerUnits(gg, p).filter(x => kw(x, 'HERETIC ASTARTES'))) before.set(t, U.alive(t).length); });
  g.on('afterShooting', async (gg, u) => { if (u.owner === p || gg.phase !== 'shooting' || gg.active === p) return; const G2 = require('./geom');
    for (const t of ownerUnits(gg, p).filter(x => kw(x, 'HERETIC ASTARTES'))) { if (!before.has(t) || !(U.alive(t).length < before.get(t)) || !U.alive(t).length || t.location !== 'battlefield' || t.battleShocked || rushed.has(t)) continue;
      if (!U.alive(u).length || u.location !== 'battlefield') continue; rushed.add(t);
      if ((await choose(gg, p, ['No mover', 'Rush move de 3"'], `Fanatical Onslaught: ${t.name} puede hacer un Rush move de hasta 3" hacia ${u.name}`)).startsWith('No')) continue;
      const nd = m => Math.min(...U.alive(u).map(a => G2.hdist(m, a)));
      await gg.runMove(t, p, 'normal', { maxFor: () => 3, passMVEnemies: true, while: saved => { for (const m of U.alive(t)) { const s = saved.get(m.id); if (!s || (s.x === m.x && s.y === m.y)) continue; const d0 = Math.min(...U.alive(u).map(a => Math.hypot(s.x - a.x, s.y - a.y) - (m.r || 0) - (a.r || 0))), d1 = nd(m); if (d1 > d0 + 1e-9) return 'Cada modelo debe terminar lo más cerca posible de la unidad atacante'; } return null; } }, { mode: 'normal', skies: false }); } before.clear(); }); } });
reg('Unerring Strike', { install(g, p) { g.on('startOfBattle', async gg => { for (const u of ownerUnits(gg, p).filter(x => kw(x, 'AELDARI'))) u.flags.baMoveHatch = { reduce: 2, name: 'Unerring Strike: −2" al movimiento de cada modelo' }; }); } });
reg('Beseechment Codes', { install(g, p) { g.on('startOfBattle', async gg => { for (const u of ownerUnits(gg, p).filter(x => kw(x, 'VOIDFARERS'))) u.flags.baMoveHatch = { reduce: 0, name: 'Beseechment Codes' }; }); } });
reg('Focused Ka’tah', { install(g, p) { (g.baFocusedKatah ||= {})[p] = true; const used = new Set(); (g._baFocusedStance ||= {});
  const prev = g.baFocusedPick; g.baFocusedPick = async who => { if (prev) await prev(who); if (who !== p) return; g._baFocusedStance[p] = null;
    const left = ['Dacatarai', 'Kaptaris', 'Rendax'].filter(x => !used.has(x)); if (!left.length) return;
    const c = await choose(g, p, ['(ninguna)', ...left], 'Focused Ka’tah: Ka’tah Stance activa para todo tu ejército en esta fase de Lucha (cada una una vez por batalla)'); if (!left.includes(c)) return;
    used.add(c); g._baFocusedStance[p] = c; await g.notify(`Focused Ka’tah: ${c.toUpperCase()} activa para tu ejército hasta el final de la fase.`, p); }; } });
reg('Insidious Ambushers', { install(g, p) { for (const u of ownerUnits(g, p)) if (kw(u, 'GENESTEALER CULTS') && hasFaction(u, 'Cult Ambush')) BD.loseAbility(u, 'Cult Ambush'); } });   // el orden de despliegue se resuelve en phase_misc.js (deployArmies)
reg('Auspex Ghosts', { install(g, p) { for (const u of ownerUnits(g, p)) for (const n of ['Synapse', 'Cult Ambush']) if (hasFaction(u, n)) BD.loseAbility(u, n); } });
reg('Pre-Emptive Strike', { install(g, p) { let done = false;
  g.on('startOfPhase', async (gg, ph, who) => { if (done || ph !== 'movement' || who !== p || gg.round !== 1) return; done = true;
    const cand = ownerUnits(gg, p).filter(u => kw(u, 'GREY KNIGHTS') && u.location === 'reserves' && U.alive(u).length && U.alive(u).every(m => U.modelKw(m).includes('DEEP STRIKE') || (m.mods && m.mods.deepStrike))); if (!cand.length) return;
    const u = await gg.ask('selectFriendlyUnit', p, { units: cand, reason: 'Pre-Emptive Strike: unidad GREY KNIGHTS en Reserves para Deep Strike en cualquier punto a más de 6" de los enemigos (opcional)' }, () => null); if (!u || !cand.includes(u)) return;
    const ok = await gg.ingressMove(u, p, { awayDist: 6, noCharge: true, baForceDeep: true }); if (ok) await gg.notify(`Pre-Emptive Strike: ${u.name} llega por Deep Strike y no es elegible para declarar cargas este turno.`, p); }); } });
reg('Living Flame', { install(g, p) { g.on('startOfBattle', async gg => { for (const u of ownerUnits(gg, p).filter(x => allKw(x, 'TZEENTCH', 'LEGIONES DAEMONICA'))) { u.flags.baLivingFlame = true;
  D.mkEff(gg, p, 'Living Flame', u, [{ k: 'atk.abil', scope: 'ranged', abil: 'SUSTAINED HITS 1', cond: { fn: (g3, a, m, t) => !!t && g3.engagedWith(t).some(x => x.owner === p) } }], 'battle'); } }); } });
reg('Transdimensional Reinforcement', { install(g, p) {
  for (const u of ownerUnits(g, p)) if (hasFaction(u, 'Reanimation Protocols')) { BD.loseAbility(u, 'Reanimation Protocols'); if (!kw(u, 'CHARACTER')) u.flags.baTransdim = { used: false }; }
  const request = async (gg, u, why) => { const t = u.flags.baTransdim; if (!t || t.used) return; t.used = true;
    const dead = u.models.filter(m => m.destroyed); if (!dead.length) return;
    const rolls = dead.map(() => gg.dice.d6()), n = rolls.filter(x => x >= 5).length; await gg.notify(`Transdimensional Reinforcement (${why}): ${u.name} tira ${rolls.join(', ')} → ${n} modelo(s) devuelto(s).`, p); if (!n) return;
    const wasDestroyed = !!u.destroyed || !U.alive(u).length, prev = U.alive(u).map(m => ({ m, x: m.x, y: m.y, on: m.onBattlefield })), back = dead.slice(0, n);
    for (const m of back) { m.destroyed = false; m.wounds = m.prof.W; m.pendingRemoval = false; m.onBattlefield = false; }
    const prevLoc = u.location; if (wasDestroyed) u.destroyed = false; if (!gg.units.includes(u)) gg.units.push(u);
    const keep = wasDestroyed ? [] : prev.map(x => x.m); if (!wasDestroyed) for (const x of prev) x.m.onBattlefield = false;   // «containing just the returned models» (unidad destruida); si seguía viva se vuelve a colocar entera
    u.location = 'reserves'; const ok = await gg.ingressMove(u, p, { baForceEZ: true });
    if (!ok) { for (const m of back) { m.destroyed = true; m.wounds = 0; m.onBattlefield = false; } for (const x of prev) { x.m.x = x.x; x.m.y = x.y; x.m.onBattlefield = x.on; } u.location = prevLoc; if (wasDestroyed) u.destroyed = true; await gg.notify(`Transdimensional Reinforcement: no se pudo colocar a ${u.name} en una Entry Zone; permanece destruida/sin cambios.`, p); } };
  g.on('unitDestroyed', async (gg, u) => { if (u.owner === p && u.flags.baTransdim && !u.flags.baTransdim.used) await request(gg, u, 'unidad destruida'); });
  g.on('startOfCommand', async (gg, who) => { if (who !== p) return; for (const u of ownerUnits(gg, p)) { const t = u.flags.baTransdim; if (!t || t.used || u.location !== 'battlefield' || !U.alive(u).length || !u.models.some(m => m.destroyed)) continue;
    if ((await choose(gg, p, ['No solicitar', 'Solicitar refuerzo'], `Transdimensional Reinforcement: ${u.name} (una vez por batalla)`)).startsWith('Solicitar')) await request(gg, u, 'fase de Mando'); } }); } });
reg('Regenerative Agony', { install(g, p) { let key = null, cnt = 0, paid = false; const roundDone = new Set(); const prev = g.baFnpSucc;
  g.baFnpSucc = (m, k) => { if (prev) prev(m, k); const u = m && m.unit; if (!u || u.owner !== p || !kw(u, 'HAEMONCULUS COVENS') || !(k > 0)) return; const pk = g.phaseKey(); if (key !== pk) { key = pk; cnt = 0; paid = false; } cnt += k;
    if (cnt >= 4 && !paid) { paid = true; const pl = g.players[p]; pl.res = pl.res || {}; pl.res.PAIN = (pl.res.PAIN || 0) + 1; g.notify(`Regenerative Agony: 4 o más tiradas de Feel No Pain superadas en esta fase → ganas 1 Pain token.`, p); } };
  g.on('unitEmpowered', async (gg, u) => { if (u.owner !== p || !kw(u, 'HAEMONCULUS COVENS') || roundDone.has(gg.round)) return; roundDone.add(gg.round);
    const r = gg.dice.d6(); await gg.notify(`Regenerative Agony: D6 = ${r} para ${u.name}${r === 1 ? ' → sin efecto' : ''}.`, p); if (r === 1) return;
    const wracks = kw(u, 'WRACKS'), heal = r === 6 ? 2 : 1, hurt = U.alive(u).filter(m => m.wounds < m.prof.W), dead = u.models.filter(m => m.destroyed);
    if (wracks && dead.length) { const m = dead[0], pos = require('./effects').returnSlot(gg, u, m); if (pos) { m.x = pos.x; m.y = pos.y; m.destroyed = false; m.wounds = m.prof.W; m.onBattlefield = true; m.pendingRemoval = false; await gg.notify(`Regenerative Agony: vuelve un modelo destruido de ${u.name} con todas sus heridas.`, p); } }
    else if (!wracks && hurt.length) { const m = hurt[0]; const h = Math.min(heal, m.prof.W - m.wounds); m.wounds += h; await gg.notify(`Regenerative Agony: un modelo de ${u.name} recupera ${h} herida(s).`, p); } }); } });
function install(g) {
  if (g._baRulesInstalled) return; g._baRulesInstalled = true;
  const rep = (g._baAdaptReport ||= []);
  for (const p of [0, 1]) for (const d of BD.detsOf(g, p)) for (const sec of ['Army Rule', 'Detachment Rule']) {
    const L = d.sections[sec] || []; if (!L.length) continue; const name = L[0].trim(), r = REG[norm(name)];
    if (r) r.install(g, p, d); else rep.push(`regla sin automatizar: ${d.name} (${sec}): ${name}`); }
}
module.exports = { REG, install, persistent, reg };
