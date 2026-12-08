const assert = require('assert'); const { Game, U } = require('../index'); const R = require('../roster'); const D = require('../detrules');
(async () => {
  const db = R.loadDB();
  const mk = (det) => { const a = R.makeUnit(db, 'INTERCESSOR SQUAD', { owner: 0, count: 5 }); a.location = 'battlefield'; const e = R.makeUnit(db, 'INTERCESSOR SQUAD', { owner: 1, count: 5 }); e.location = 'battlefield';
    const g = new Game({ units: [a, e], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 3, stratagems: [] }); g.players[0].detachment = det; g.askFn = async (k, p, pl, d) => d(); const notes = []; const n0 = g.notify.bind(g); g.notify = async (m, p) => { notes.push(m); return n0(m, p); };
    D.install(g, 0); return { g, a, e, notes }; };
  { // Godhammer: +1 Hit solo si desembarcó; battle-shock al declarar carga
    const { g, a, e, notes } = mk('Godhammer Assault Force'); await g.trigger('startOfBattle');
    assert((g.activeEffects || []).some(x => x.stratagem === 'Shock and Awe' && x.target === a), 'efecto +1 Hit instalado');
    g.tf(a).disembarked = 'normal'; g.battleShockCalls = 0; await g.trigger('chargeTargetsSelected', a, [e], 0);
    assert(notes.some(m => /Shock and Awe/.test(m) && /battle-shock/.test(m)), 'test de battle-shock anunciado');
    notes.length = 0; const a2 = a; g.tf(a2).disembarked = null; await g.trigger('chargeTargetsSelected', a2, [e], 0); assert(!notes.some(m => /Shock and Awe/.test(m)), 'sin desembarco no hay test'); }
  { // Liberator Assault Group: +2 S / +1 A solo si cargó
    const { g, a, notes } = mk('Liberator Assault Group'); await g.trigger('startOfBattle');
    await g.trigger('unitSelectedToFight', a, 0); assert(!notes.some(m => /Red Thirst/.test(m)), 'sin carga no se activa');
    g.tf(a).charged = true; await g.trigger('unitSelectedToFight', a, 0);
    assert(notes.some(m => /Red Thirst/.test(m)), 'tras cargar se anuncia'); assert((g.activeEffects || []).some(x => x.stratagem === 'The Red Thirst' && x.target === a && x.ops.some(o => o.k === 'wep.A' && o.n === 1) && x.ops.some(o => o.k === 'atk.mod' && o.n === 2))); }
  { // Company of Hunters: ASSAULT + elig tras fall back; BATTLELINE a Outrider Squad
    const { g, a } = mk('Company of Hunters'); await g.trigger('startOfBattle');
    const ef = (g.activeEffects || []).filter(x => x.stratagem === 'Masters of Manoeuvre' && x.target === a);
    assert(ef.some(x => x.ops.some(o => o.k === 'atk.abil' && o.abil === 'ASSAULT')) && ef.some(x => x.ops.some(o => o.k === 'unit.elig' && o.do === 'shoot' && o.after === 'fellback')), 'ASSAULT + disparar tras fall back');
    assert(!ef.some(x => x.ops.some(o => o.k === 'unit.elig' && o.do === 'declare a charge')), 'no MOUNTED: sin carga tras fall back'); }
  { // Unforgiven: OC 1 en battle-shock y +1 OC elegido en Command
    const { g, a, notes } = mk('Unforgiven Task Force'); await g.trigger('startOfBattle'); const m = a.models[0];
    const oc0 = U.ocOf ? U.ocOf(m) : null; a.battleShocked = true; const ocBS = U.ocOf ? U.ocOf(m) : null; a.battleShocked = false;
    assert.strictEqual(ocBS, 1, 'battle-shocked → OC 1'); await g.trigger('startOfCommand', 0); assert(notes.some(x => /Grim Resolve/.test(x)));
    assert.strictEqual(U.ocOf(m), oc0 + 1, '+1 OC hasta la siguiente Command'); a.battleShocked = true; assert.strictEqual(U.ocOf(m), 2, 'en battle-shock: 1 + 1'); a.battleShocked = false; }
  { // 1st Company TF: una vez por batalla, repetir herida contra el objetivo de Oath
    const { g, a, e, notes } = mk('1st Company Task Force'); await g.trigger('startOfBattle'); g.askFn = async (k, p, pl, d) => k === 'useUnitAbility' ? true : d();
    g.oathTarget = { 0: e }; await g.trigger('startOfCommand', 0); await g.trigger('oathTargetChosen', 0);
    assert(notes.some(x => /Extremis-level Threat/.test(x)), 'activada'); const n = notes.length;
    await g.trigger('startOfCommand', 0); await g.trigger('oathTargetChosen', 0); assert.strictEqual(notes.filter(x => /Extremis-level Threat/.test(x)).length, 1, 'solo una vez por batalla'); }
  { // Saga of the Hunter: tally y Saga completada
    const { g, a, e, notes } = mk('Saga of the Hunter'); g.battleSize = 'INCURSION'; await g.trigger('startOfBattle');
    g.engagedWith = () => [e]; await g.trigger('unitSelectedToFight', a, 0); e.models.forEach(m => { m.destroyed = true; }); assert.strictEqual(U.alive(e).length, 0);
    await g.trigger('afterFight', a); assert(notes.some(x => /tally sube a 1 de 2/.test(x)), 'tally 1/2');
    const e2 = R.makeUnit(db, 'INTERCESSOR SQUAD', { owner: 1, count: 5 }); e2.location = 'battlefield'; g.units.push(e2); g.engagedWith = () => [e2]; await g.trigger('unitSelectedToFight', a, 0); e2.models.forEach(m => { m.destroyed = true; });
    await g.trigger('afterFight', a); assert(notes.some(x => /Saga of the Hunter completada/.test(x)), 'Saga completada con 2 en Incursion');
    assert((g.activeEffects || []).filter(x => x.stratagem === 'Pack’s Quarry').length === 0, 'sin SPACE WOLVES no hay efecto'); }
  { const { g, a } = mk('Firestorm Assault Force'); await g.trigger('startOfBattle');
    const ef = (g.activeEffects || []).filter(x => x.stratagem === 'Close-range Eradication' && x.target === a);
    assert(ef.some(x => x.ops.some(o => o.k === 'atk.abil' && o.abil === 'ASSAULT')) && ef.some(x => x.ops.some(o => o.k === 'atk.mod' && o.stat === 's' && o.n === 1 && o.cond && o.cond.within === 12)), 'Firestorm: ASSAULT y +1 S a 12"'); }
  { const E = require('../effects'); const calls = []; const orig = E.runPostMove; E.runPostMove = async (g, j) => { calls.push(j); };
    const { g, a, notes } = mk('Armoured Speartip'); const lr = R.makeUnit(db, 'LAND RAIDER', { owner: 0, count: 1 }); lr.location = 'battlefield'; const rh = R.makeUnit(db, 'RHINO', { owner: 0, count: 1 }); rh.location = 'battlefield'; g.units.push(lr, rh);
    await g.trigger('startOfBattle'); assert(U.unitKeywords(lr).has('HEAVY TRANSPORT'), 'Land Raider es HEAVY TRANSPORT'); assert(!U.unitKeywords(rh).has('HEAVY TRANSPORT'), 'Rhino no');
    g.tf(a).disembarkedFrom = rh; g.tf(rh).movedKind = 'ingress'; await g.trigger('unitDisembarked', a, 0); assert.strictEqual(calls.length, 0, 'transporte llegado de reservas: sin movimiento');
    g.tf(rh).movedKind = 'normal'; await g.trigger('unitDisembarked', a, 0); assert.strictEqual(calls.length, 1); assert(calls[0].dist >= 1 && calls[0].dist <= 6 && calls[0].noFly, 'D6 sin FLY');
    g.tf(a).disembarkedFrom = lr; g.tf(lr).movedKind = 'advance'; await g.trigger('unitDisembarked', a, 0); assert.strictEqual(calls.length, 2); assert(calls[1].dist >= 4 && calls[1].dist <= 6, 'Heavy: D3+3');
    E.runPostMove = orig; }
  { const { g, a, notes } = mk('Librarius Conclave'); a.keywords = [...(a.keywords || []), 'PSYKER']; const pk = R.makeUnit(db, 'LIBRARIAN', { owner: 0, count: 1 }); pk.location = 'battlefield'; g.units.push(pk);
    g.askFn = async (k, p, pl, d) => k === 'chooseAbilityOption' ? 'Divination Discipline' : d(); g.round = 1; await g.trigger('startOfRound');
    if (U.unitKeywords(pk).has('PSYKER')) { assert((g.activeEffects || []).some(x => x.stratagem === 'Divination Discipline' && x.target === pk), 'efecto aplicado al PSYKER'); assert(notes.some(x => /Psychic Disciplines: Divination Discipline/.test(x))); 
      g.askFn = async (k, p, pl, d) => k === 'chooseAbilityOption' ? 'Biomancy Discipline' : d(); await g.trigger('startOfRound'); assert(!(g.activeEffects || []).some(x => x.stratagem === 'Divination Discipline' && !x.ended), 'la disciplina anterior termina'); assert((g.activeEffects || []).some(x => x.stratagem === 'Biomancy Discipline' && x.target === pk)); }
    else console.log('(aviso: LIBRARIAN sin PSYKER en la DB)'); }
  { const { g, a } = mk('Reclamation Force'); g.scenario.objectives = [{ id: 'o1', x: 10, y: 10, controller: 0, role: 'central' }]; a.models.forEach(m => { m.x = 10; m.y = 10; }); const TT = require('../terrain');
    g.inObjectiveRange = u => (g.scenario.objectives || []).some(o => U.alive(u).some(m => TT.inRange(m, o, g.scenario))); await g.trigger('startOfBattle'); await g.trigger('startOfPhase', 'command', 0);
    const ef = (g.activeEffects || []).filter(x => x.stratagem === 'Oath of Reclamation' && x.target === a); assert(ef.length === 1);
    const dm = ef[0].ops.find(o => o.k === 'def.mod'), am = ef[0].ops.find(o => o.k === 'atk.mod');
    assert(dm.fn(g, null, { S: 12 }, a), 'objetivo controlado y S>T: -1 a herir'); assert(!dm.fn(g, null, { S: 1 }, a), 'S<=T: no'); assert(am.cond.fn(g, a, null, a), '+1 AP en melé contra unidad en rango de objetivo');
    g.updateObjectives = () => {}; g.scenario.objectives[0].controller = 1; await g.trigger('startOfPhase', 'command', 0); assert(!dm.fn(g, null, { S: 12 }, a), 'objetivo no controlado al inicio de fase: no'); }
  { const { g, a, notes } = mk('Orbital Assault Force'); g.battleSize = 'INCURSION'; let n = 0; g.askFn = async (k, p, pl, d) => k === 'selectFriendlyUnit' ? (n++ === 0 ? a : null) : d();
    await g.trigger('declareFormations'); assert(notes.some(x => /Rapid-drop Deployment: .* tiene Deep Strike/.test(x)), 'Deep Strike concedido'); await g.trigger('startOfBattle');
    const ef = (g.activeEffects || []).filter(x => x.stratagem === 'Rapid-drop Deployment' && x.target === a); const rw = ef.flatMap(x => x.ops).find(o => o.what === 'wound'), rh = ef.flatMap(x => x.ops).find(o => o.what === 'hit');
    assert(!rw.cond.fn(g, a), 'sin setUp: no repite'); g.tf(a).setUp = true; assert(rw.cond.fn(g, a) && !rh.cond.fn(g, a), 'puesta en el campo: wound 1; sin Drop Pod no Hit'); g.tf(a).disembarkedKw = ['DROP POD']; assert(rh.cond.fn(g, a), 'Drop Pod: también Hit 1'); }
  { const { g, a, e } = mk('Vindication Task Force'); a.keywords = [...(a.keywords || []), 'ANCIENT', 'CRUSADER SQUAD']; g.scenario.objectives = [{ id: 'o1', x: 10, y: 10, controller: 0, role: 'central' }]; a.models.forEach(m => { m.x = 10; m.y = 10; }); const TT = require('../terrain');
    g.inObjectiveRange = u => (g.scenario.objectives || []).some(o => U.alive(u).some(m => TT.inRange(m, o, g.scenario))); await g.trigger('startOfBattle');
    const ef = (g.activeEffects || []).filter(x => x.stratagem === 'Purge and Sanctify' && x.target === a); const dm = ef.flatMap(x => x.ops).find(o => o.k === 'def.mod');
    assert(dm && dm.fn(g, null, { S: 12 }, a), 'ANCIENT en objetivo y S>T: -1 a herir'); assert(!dm.fn(g, null, { S: 1 }, a), 'S<=T: no'); a.models.forEach(m => { m.x = 50; m.y = 40; }); assert(!dm.fn(g, null, { S: 12 }, a), 'fuera de rango de objetivo: no');
    assert(ef.flatMap(x => x.ops).some(o => o.k === 'unit.flag' && o.flag === 'surgeObjective'), 'CRUSADER SQUAD: Righteous Zeal hacia el objetivo'); }
  { const { g, a, e } = mk("Lion\u2019s Blade Task Force"); a.keywords = [...(a.keywords || []), 'RAVENWING']; const dw = R.makeUnit(db, 'INTERCESSOR SQUAD', { owner: 0, count: 5 }); dw.location = 'battlefield'; dw.keywords = [...(dw.keywords || []), 'DEATHWING']; g.units.push(dw); await g.trigger('startOfBattle');
    assert(a.flags.forceDesperateOnEnemies && a.flags.hazardMinusShocked && a.flags.forceDesperateExcl.includes('VEHICLE'), 'RAVENWING fuerza Desperate Escape');
    g.engagedWith = u => u === a ? [e] : []; assert.strictEqual(dw.flags.chargeTgtMod(g, dw, [e]), 2, '+2 a la carga si el objetivo está enganchado con RAVENWING'); assert.strictEqual(dw.flags.chargeTgtMod(g, dw, []), 0); }
  { const { g, a } = mk('Companions of Vehemence'); await g.trigger('startOfBattle'); assert(a.flags.advReroll && a.flags.rrCharge, 'Righteous Fervour: repetir Advance y Charge'); }
  { const { g, a, notes } = mk('Headhunter Task Force'); const lr = R.makeUnit(db, 'LAND RAIDER', { owner: 0, count: 1 }); lr.location = 'battlefield'; g.units.push(lr); await g.trigger('startOfBattle');
    assert(U.unitKeywords(lr).has('TANK ACE') && !U.unitKeywords(a).has('TANK ACE'), 'VEHICLE sin FLY/WALKER es TANK ACE'); assert(lr.flags.noAdvRoll && lr.flags.advBonus === 6, 'Advance sin tirada: +6"');
    const rr = (g.activeEffects || []).filter(x => x.target === lr).flatMap(x => x.ops).find(o => o.k === 'atk.rr' && o.what === 'damage'); g.phase = 'shooting'; g.active = 0; assert(rr.cond.fn(g, lr), 'repite daño si no avanzó'); g.tf(lr).advanced = true; assert(!rr.cond.fn(g, lr), 'no si avanzó'); }
  { const { g, a } = mk('Anvil Siege Force'); const Wp = require('../weapons'); const ws = a.models[0].weapons.filter(w => w.range !== 'Melee'); const heavyBefore = ws.filter(w => Wp.has(w, 'HEAVY').length); await g.trigger('startOfBattle');
    assert(ws.every(w => Wp.has(w, 'HEAVY').length), 'todas las armas a distancia tienen HEAVY'); const wd = (g.activeEffects || []).filter(x => x.target === a).flatMap(x => x.ops).find(o => o.k === 'atk.mod' && o.stat === 'to wound');
    assert(wd, 'bono a herir'); g.tf(a).stationary = true; const nW = ws.filter(w => w._origHeavy).length; assert.strictEqual(nW, heavyBefore.length, 'solo las que ya tenían HEAVY'); if (nW) assert(wd.cond.fn(g, a, null, null, ws.find(w => w._origHeavy))); const nw = ws.find(w => !w._origHeavy); if (nw) assert(!wd.cond.fn(g, a, null, null, nw), 'sin HEAVY original: no +1'); g.tf(a).stationary = false; if (nW) assert(!wd.cond.fn(g, a, null, null, ws.find(w => w._origHeavy)), 'si se movió: no'); }
  { const { g, a, e } = mk('Vanguard Spearhead'); await g.trigger('startOfBattle'); a.models.forEach((m, i) => { m.x = 10 + i; m.y = 10; }); e.models.forEach((m, i) => { m.x = 40 + i; m.y = 10; m.r = m.r || .5; });
    const dm = (g.activeEffects || []).filter(x => x.target === a).flatMap(x => x.ops).find(o => o.k === 'def.mod' && o.stat === 'to hit'); const far = { melee: false, attModel: e.models[0] };
    assert(dm.fn(g, e, far, a), 'atacante a >12": -1 a impactar'); assert(a.flags.coverFn(g, e, e.models[0]), 'y Benefit of Cover'); e.models.forEach((m, i) => { m.x = 15 + i; });
    assert(!dm.fn(g, e, far, a) && !a.flags.coverFn(g, e, e.models[0]), 'a 12" o menos: nada'); assert(!dm.fn(g, e, { melee: true, attModel: e.models[0] }, a)); }
  { const { g, a } = mk('The Lost Brethren'); a.keywords = [...(a.keywords || []), 'DEATH COMPANY']; await g.trigger('startOfBattle'); const ops = (g.activeEffects || []).filter(x => x.target === a).flatMap(x => x.ops).filter(o => o.k === 'atk.rr');
    const all = ops.find(o => o.v === 'all'), one = ops.find(o => o.v === 1); assert(!all.cond.fn(g, a) && !one.cond.fn(g, a), 'completa: no repite'); a.models[0].destroyed = true; assert(one.cond.fn(g, a) && !all.cond.fn(g, a), 'por debajo de la fuerza inicial: repite 1s');
    a.models.slice(0, 3).forEach(m => { m.destroyed = true; }); assert(all.cond.fn(g, a) && !one.cond.fn(g, a), 'por debajo de la mitad: repite cualquiera'); }
  { const { g, a, notes } = mk('The Angelic Host'); a.keywords = [...(a.keywords || []), 'JUMP PACK']; g.battleSize = 'INCURSION'; g.engagedWith = () => []; g.askFn = async (k, p, pl, d) => k === 'selectFriendlyUnit' ? a : d();
    await g.trigger('endOfTurn', 0); assert.strictEqual(a.location, 'battlefield', 'no al final de tu propio turno'); await g.trigger('endOfTurn', 1);
    assert.strictEqual(a.location, 'reserves', 'pasa a Reservas'); assert((g.activeEffects || []).some(x => x.stratagem === 'Upon Wings of Fire' && x.target === a && !x.ended), 'tiene Deep Strike'); await g.trigger('unitSetUp', a, 0); assert((g.activeEffects || []).filter(x => x.stratagem === 'Upon Wings of Fire').every(x => x.ended), 'Deep Strike solo esa llegada'); }
  { const { g, a } = mk('Company of Hunters'); a.keywords = [...(a.keywords || []), 'MOUNTED']; await g.trigger('startOfBattle');
    const ef = (g.activeEffects || []).filter(x => x.stratagem === 'Masters of Manoeuvre' && x.target === a).flatMap(x => x.ops);
    assert(ef.some(o => o.k === 'unit.elig' && o.do === 'declare a charge' && o.after === 'fellback') && ef.some(o => o.k === 'unit.elig' && o.do === 'declare a charge' && o.after === 'advanced'), 'MOUNTED: cargar tras avanzar o retirarse'); }
  { const { g, a, e } = mk('Saga of the Hunter'); a.keywords = [...(a.keywords || []), 'SPACE WOLVES']; g.battleSize = 'INCURSION'; await g.trigger('startOfBattle');
    const ops = (g.activeEffects || []).filter(x => x.stratagem === 'Pack’s Quarry' && x.target === a).flatMap(x => x.ops); const hit = ops.find(o => o.stat === 'to hit'), wnd = ops.find(o => o.stat === 'to wound');
    const ex = R.makeUnit(db, 'INTERCESSOR SQUAD', { owner: 1, count: 3 }); ex.location = 'battlefield'; g.engagedWith = () => []; assert(hit.cond.fn(g, a, null, ex), 'mas modelos que el objetivo: +1 impactar'); assert(!hit.cond.fn(g, a, null, e), 'igual numero (5 v 5) y sin aliados: no');
    assert(!wnd.cond.fn(g, a, null, ex), 'Saga sin completar: sin +1 herir'); g.sagaHunter[0].done = true; assert(wnd.cond.fn(g, a, null, ex), 'Saga completada: +1 herir');
    const ally = R.makeUnit(db, 'INTERCESSOR SQUAD', { owner: 0, count: 5 }); ally.location = 'battlefield'; g.units.push(ally); g.engagedWith = t => t === e ? [a, ally] : []; assert(hit.cond.fn(g, a, null, e), 'aliado ADEPTUS ASTARTES enganchado con el objetivo: +1'); }
  { const { g, a, e } = mk('Kroot Raiding Party'); a.keywords = [...(a.keywords || []), 'KROOT']; g.dice.d6 = () => 5; await g.trigger('snapSelected', e, 1);
    assert(g.targetBanned(e, a, 'snap'), 'Overwatch no puede apuntar a KROOT tras 4+'); assert(!g.targetBanned(e, a, 'shoot')); g.turn++; assert(!g.targetBanned(e, a, 'snap'), 'solo ese turno'); g.turn--; g.dice.d6 = () => 2; const e2 = R.makeUnit(db, 'INTERCESSOR SQUAD', { owner: 1, count: 2 }); await g.trigger('snapSelected', e2, 1); assert(!g.targetBanned(e2, a, 'snap'), 'con 1-3 no'); }
  { const { g, a } = mk('Starfire Cadre'); a.keywords = [...(a.keywords || []), 'T’AU EMPIRE']; await g.trigger('startOfBattle'); const ops = (g.activeEffects || []).filter(x => x.target === a).flatMap(x => x.ops); assert(ops.some(o => o.stat === 'to hit' && o.n === 1) && ops.some(o => o.abil === 'SUSTAINED HITS 1'), 'Markerlight Precision instalado'); }
  console.log('godhammer+redthirst+hunters+unforgiven+1stcompany+hunter+firestorm+speartip+librarius+reclamation+orbital+vindication+lionsblade+vehemence+headhunter+anvil+vanguard+lostbrethren+angelichost+mounted+quarry+kroot+starfire OK');
})().catch(e => { console.error(e); process.exit(1); });
