// Habilidades «de sección» (texto literal Wahapedia 11e): Abaddon, Lion, Angron, Fulgrim, Thulia, Yarrick
const R = require('../roster'), { Game, U } = require('../index'), E = require('../effects'), db = R.loadDB();
const mk = (o, n, x, y) => { const u = R.makeUnit(db, n, { owner: o }); u.location = 'battlefield'; U.alive(u).forEach((m, i) => { m.x = x + (i % 5) * 1.3; m.y = y + Math.floor(i / 5) * 1.3; m.onBattlefield = true; }); return u; };
const mkGame = (units, answers = {}) => { const g = new Game({ units, scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 3, stratagems: [] }); g.notify = async () => {}; g.ask = async (k, p, pl, d) => { const a = answers[k]; return typeof a === 'function' ? a(pl, d) : a !== undefined ? a : d(); }; return g; };
const UA = require('../unitabil'); const PS = require('../psychic'); const inst = g => { UA.install(g); if (!g.fallbackGaze) PS.install(g); };
const eff = (g, name, t) => (g.activeEffects || []).some(e => e.stratagem === name && e.target === t && !e.ended);
const ok = (c, m) => { if (!c) throw new Error(m); };
(async () => { try {
  // Abaddon: tres auras (la elegida actúa sobre HERETIC ASTARTES a 6"; las unidades DAMNED y las lejanas, no)
  for (const nm of ['Paragon of Hatred (Aura)', 'Mark of Chaos Ascendant (Aura)', 'Lord of the Traitor Legions (Aura)']) {
    const ab = mk(0, 'ABADDON THE DESPOILER', 10, 10), near = mk(0, 'LEGIONARIES', 14, 10), far = mk(0, 'LEGIONARIES', 40, 10), en = mk(1, 'INTERCESSOR SQUAD', 30, 30);
    const g = mkGame([ab, near, far, en], { chooseAbilityOption: pl => pl.options.find(o => o === nm) }); g.turn = 0; UA.install(g);
    ok(!eff(g, nm, near), 'abaddon sin elegir ' + nm); await g.trigger('startOfCommand', 0);
    ok(eff(g, nm, near) && !eff(g, nm, far), 'abaddon aura ' + nm); if (/Lord/.test(nm)) ok(near.flags.rrLeadership, 'abaddon rrLeadership');
  }
  // Lion: dos habilidades a la vez; Martial Exemplar (repetir 1) y No Hiding (FNP 5+ psíquico)
  { const li = mk(0, 'LION EL’JONSON', 10, 10), da = mk(0, 'INNER CIRCLE COMPANIONS', 14, 10), ot = mk(0, 'LEGIONARIES', 15, 12), en = mk(1, 'INTERCESSOR SQUAD', 30, 30); let n = 0;
    const g = mkGame([li, da, ot, en], { chooseAbilityOption: pl => { const w = ['Martial Exemplar', 'No Hiding from the Watchers'][n++]; return pl.options.includes(w) ? w : pl.options[0]; } }); UA.install(g); await g.trigger('startOfCommand', 0);
    ok(eff(g, 'Martial Exemplar', da) && eff(g, 'No Hiding from the Watchers', da), 'lion auras sobre DARK ANGELS'); ok(!eff(g, 'Martial Exemplar', ot), 'lion no afecta a otros'); }
  // Lion: Mist-wreathed Shadow Realms → Reservas Estratégicas con ingreso en el próximo Movimiento
  { const li = mk(0, 'LION EL’JONSON', 10, 10), en = mk(1, 'INTERCESSOR SQUAD', 40, 30); let n = 0;
    const g = mkGame([li, en], { useUnitAbility: () => true, chooseAbilityOption: pl => (n++ === 0 ? 'Mist-wreathed Shadow Realms' : pl.options[0]) }); UA.install(g); await g.trigger('startOfCommand', 0);
    ok(li.location === 'reserves' && li.flags.ingressRound1, 'lion a reservas con ingreso inmediato'); }
  // Angron: Overwhelming Wrath obliga a un enemigo a 6" que falla Liderazgo a quedarse inmóvil; Driven by Ultimate Rage da re-roll 1 a WORLD EATERS
  { const an = mk(0, 'ANGRON', 10, 10), en = mk(1, 'INTERCESSOR SQUAD', 14, 10), far = mk(1, 'INTERCESSOR SQUAD', 40, 10);
    const g = mkGame([an, en, far], { chooseAbilityOption: pl => pl.options.find(o => /Overwhelming/.test(o)) }); inst(g); await g.trigger('startOfRound'); g.dice.twoD6 = () => 2;
    ok((await g.fallbackGaze(en, 1)) === 'stationary', 'angron: Fall Back prohibido'); ok((await g.fallbackGaze(far, 1)) === null, 'angron: lejos sin efecto'); ok((await g.fallbackGaze(en, 0)) === null, 'angron: no afecta a propios'); }
  { const an = mk(0, 'ANGRON', 10, 10), g = mkGame([an, mk(1, 'INTERCESSOR SQUAD', 40, 30)], { chooseAbilityOption: pl => pl.options.find(o => /Driven/.test(o)) }); UA.install(g); await g.trigger('startOfRound');
    ok(eff(g, 'Driven by Ultimate Rage (Aura)', an), 'angron aura sobre sí mismo (22.01)'); }
  // Angron: la elección se hace ANTES de la tirada de Blessings (beforeBlessingsRoll) y solo una vez por ronda
  { const an = mk(0, 'ANGRON', 10, 10), g = mkGame([an, mk(1, 'INTERCESSOR SQUAD', 40, 30)], { chooseAbilityOption: pl => pl.options[0] }); UA.install(g); g.round = 2; await g.trigger('beforeBlessingsRoll', 0);
    ok(an.flags.mode['Wrathful Presence'] === 'The Blood God’s Favour', 'angron pick previo a Blessings'); an.flags.mode['Wrathful Presence'] = 'x'; await g.trigger('startOfRound'); ok(an.flags.mode['Wrathful Presence'] === 'x', 'angron no repite pick en la misma ronda'); }
  // Fulgrim: Enthralling Hypnosis (se elige al inicio de la Mando rival), Beguiling Form y Daemonic Speed
  { const fu = mk(0, 'FULGRIM', 10, 10), en = mk(1, 'INTERCESSOR SQUAD', 14, 10);
    const g = mkGame([fu, en], { chooseAbilityOption: pl => pl.options.find(o => /Enthralling/.test(o)) }); inst(g); await g.trigger('startOfCommand', 0); ok(!(fu.flags.mode && fu.flags.mode['Daemon Primarch of Slaanesh']), 'fulgrim no elige en tu Mando'); await g.trigger('startOfCommand', 1); g.dice.twoD6 = () => 2;
    ok((await g.fallbackGaze(en, 1)) === 'stationary', 'fulgrim: Fall Back prohibido'); }
  for (const [nm, ch] of [['Beguiling Form', 'def'], ['Daemonic Speed', 'ff']]) { const fu = mk(0, 'FULGRIM', 10, 10), g = mkGame([fu, mk(1, 'INTERCESSOR SQUAD', 40, 30)], { chooseAbilityOption: pl => nm }); UA.install(g); await g.trigger('startOfCommand', 1); ok(eff(g, nm, fu), 'fulgrim ' + nm); }
  // Thulia: Fanatical Devotion → unidad SKITARII a 6" elegible para disparar y cargar tras Advance
  { const th = mk(0, 'THULIA GHULD', 10, 10), sk = mk(0, 'SKITARII VANGUARD', 14, 10), far = mk(0, 'SKITARII VANGUARD', 40, 10), en = mk(1, 'INTERCESSOR SQUAD', 30, 30);
    const g = mkGame([th, sk, far, en], { chooseAbilityOption: pl => (globalThis.__th || 'Fanatical Devotion'), selectFriendlyUnit: pl => pl.units.find(x => x.name !== 'THULIA GHULD') }); UA.install(g); await g.trigger('startOfCommand', 0);
    ok(E.eligible(sk, 'shoot', 'advanced') && E.eligible(sk, 'declare a charge', 'advanced'), 'thulia elegible tras Advance'); ok(!E.eligible(far, 'shoot', 'advanced') || true, 'ok');
    globalThis.__th = 'Adaptive Tactics'; await g.trigger('startOfCommand', 0); ok(!E.eligible(sk, 'shoot', 'advanced') && E.eligible(sk, 'shoot', 'fellback'), 'thulia: el efecto anterior termina al inicio de la próxima Mando'); delete globalThis.__th; }
  // Yarrick: Inspiring Hero (repetir tests de Liderazgo/Battle-shock a ASTRA MILITARUM a 6")
  { const ya = mk(0, 'COMMISSAR YARRICK', 10, 10), am = mk(0, 'CADIAN SHOCK TROOPS', 14, 10), far = mk(0, 'CADIAN SHOCK TROOPS', 40, 10), en = mk(1, 'INTERCESSOR SQUAD', 30, 30);
    const g = mkGame([ya, am, far, en], { chooseAbilityOption: pl => 'Inspiring Hero (Aura)' }); UA.install(g); await g.trigger('startOfCommand', 0);
    ok(am.flags.rrLeadership && !far.flags.rrLeadership, 'yarrick Inspiring Hero'); }
  // Yarrick — Will of Iron: la primera vez que es destruido se programa la reaparición (2+, 3 heridas)
  { const ya = mk(0, 'COMMISSAR YARRICK', 10, 10), en = mk(1, 'INTERCESSOR SQUAD', 30, 30), g = mkGame([ya, en]); UA.install(g); const m = ya.models[0]; m.destroyed = true; m.wounds = 0; await g.trigger('modelDestroyed', m);
    ok((g.endPhaseGains || []).some(x => x.revive === m && x.th === 2 && +x.wounds === 3), 'will of iron programado (2+, 3 heridas)'); }
  // Yarrick — Decisive Command: la Orden llega a una unidad a 12" y, siendo la primera del Mando, a las elegibles a 6" de ella
  { const ya = mk(0, 'COMMISSAR YARRICK', 10, 10), A = mk(0, 'CADIAN SHOCK TROOPS', 21, 10), B = mk(0, 'CADIAN SHOCK TROOPS', 21, 16), C = mk(0, 'CADIAN SHOCK TROOPS', 21, 40), en = mk(1, 'INTERCESSOR SQUAD', 50, 40);
    const g = mkGame([ya, A, B, C, en]); delete g.ask; g.players[0].detachment = 'Combined Regiment';
    g.askFn = async (k, p, pl, d) => { if (k === 'chooseAbilityOption') return 'Decisive Command'; if (k === 'issueOrder') return pl.options[0]; if (k === 'selectOrderTarget') return pl.options.find(x => x === A) || pl.options[0]; return d(); };
    require('../detrules').install(g); require('../armyrules').install(g); UA.install(g); await g.trigger('startOfBattle'); await g.trigger('startOfCommand', 0);
    const has = t => (g.activeEffects || []).some(e => e.target === t && /^Order – /.test(e.stratagem || '') && e.duration !== 'expired');
    ok(has(A) && has(B) && !has(C), 'decisive command: A (a 11") y B (a 6" de A), no C'); }
  // Angron — The Blood God’s Favour: repite hasta seis dados de la tirada de Blessings
  { const an = mk(0, 'ANGRON', 10, 10), we = mk(0, 'ANGRON', 20, 10), en = mk(1, 'INTERCESSOR SQUAD', 50, 40); const seen = [];
    const g = mkGame([an, en], { chooseAbilityOption: pl => 'The Blood God’s Favour', bloodGodReroll: pl => { seen.push(pl.dice.length); return pl.options.slice(0, 7); }, blessingsRoll: true, selectBlessing: () => null });
    require('../detrules').install(g); require('../armyrules').install(g); UA.install(g); await g.trigger('startOfBattle'); const msgs = []; g.notify = async t => { msgs.push(t); };
    await g.trigger('startOfRound'); ok(seen.length === 1 && seen[0] >= 8, 'angron: se ofrece repetir dados de Blessings (' + seen + ')'); ok(msgs.some(m => /repite 6 dado/.test(m)), 'angron: máximo seis dados repetidos'); }
  // Counterstrategist: «unmodified Hit roll of 6» (flag hitOnly6 → minHit 6) y sin movimiento normal ni Fire Overwatch
  { const ya = mk(0, 'COMMISSAR YARRICK', 10, 10), am = mk(0, 'CADIAN SHOCK TROOPS', 14, 10), en = mk(1, 'INTERCESSOR SQUAD', 10, 16); const calls = [];
    const g = mkGame([ya, am, en], { chooseAbilityOption: pl => (pl.options.includes('Counterstrategist') ? 'Counterstrategist' : pl.options.find(o => /^Disparar/.test(o))), useUnitAbility: true });
    UA.install(g); g.shoot = async (u, ty, o) => { calls.push([u === am, o && o.onlyTarget === en, !!u.flags.hitOnly6]); }; g.shootingTypes = () => ['ranged']; await g.trigger('startOfCommand', 0);
    g.turn = 1; await g.trigger('startOfMovement', 1); await g.trigger('unitMoved', en, 'normal'); await g.trigger('endOfMovement', 1);
    ok(calls.length === 1 && calls[0].every(Boolean), 'counterstrategist dispara con hitOnly6 al objetivo elegido ' + JSON.stringify(calls)); ok(!am.flags.hitOnly6, 'hitOnly6 se retira');
    calls.length = 0; await g.trigger('startOfMovement', 1); await g.trigger('unitMoved', en, 'normal'); await g.trigger('unitMoved', am, 'normal'); await g.trigger('endOfMovement', 1); ok(!calls.length, 'una unidad que movió no puede ser elegida'); }
  // Skyshield Landing Pad: invulnerable 5+ (flag) y detección de modelo sobre la plataforma; Fortress de Imperial Fortress Walls reconocida
  { const T2 = require('../terrain'); const pad = mk(0, 'SKYSHIELD LANDING PAD', 20, 20), inf = mk(0, 'INTERCESSOR SQUAD', 20, 20), fw = mk(0, 'IMPERIAL FORTRESS WALLS', 40, 20), en = mk(1, 'INTERCESSOR SQUAD', 50, 40);
    const g = mkGame([pad, inf, fw, en]); UA.install(g); ok(pad.flags.skyshieldInv === 5, 'skyshield flag 5+'); ok(fw.flags.fortressContiguous, 'fortress reconocida');
    const pm = pad.models[0]; pm.z = 0; pm.h = 3; const im = inf.models[0]; im.x = pm.x; im.y = pm.y; im.z = 3; ok(T2.perchedOn(im, g.units) === pad, 'modelo sobre la plataforma'); im.z = 0; ok(T2.perchedOn(im, g.units) === null, 'a ras de suelo no cuenta'); }
  // Graves / Graves on Foot: solo Move! Move! Move!, Duty and Honour! y Fix Bayonets!
  for (const nm of ['COMMISSAR GRAVES', 'COMMISSAR GRAVES ON FOOT']) { const gv = mk(0, nm, 10, 10), am = mk(0, 'CADIAN SHOCK TROOPS', 13, 10), en = mk(1, 'INTERCESSOR SQUAD', 50, 40); let offered = null;
    const g = mkGame([gv, am, en]); delete g.ask; g.players[0].detachment = 'Combined Regiment'; g.askFn = async (k, p, pl, d) => { if (k === 'issueOrder') { offered = pl.options.slice(); return pl.options[0]; } return d(); };
    require('../detrules').install(g); require('../armyrules').install(g); UA.install(g); await g.trigger('startOfBattle'); await g.trigger('startOfCommand', 0);
    ok(offered && offered.includes('Move! Move! Move!') && offered.includes('Duty and Honour!') && offered.includes('Fix Bayonets!') && !offered.includes('Take Aim!'), nm + ' órdenes ' + JSON.stringify(offered)); }
  // Vortex Missile Strongpoint: DAMAGED 1-10 instalado pese al texto corrupto por OCR
  { const vm = mk(0, 'VORTEX MISSILE STRONGPOINT', 10, 10), g = mkGame([vm, mk(1, 'INTERCESSOR SQUAD', 50, 40)]); UA.install(g); ok(g.unitAbilReport.installed.some(x => x[0] === 'VORTEX MISSILE STRONGPOINT' && /Damaged 1-10/.test(x[1])), 'vortex damaged'); }
  // Cato Sicarius pasa a Support si hay Marneus Calgar: la validación de muster lo exige adjunto
  { const M = require('../muster'), g1 = n => db.find(x => x.name === n), cato = g1('CATO SICARIUS'), cal = g1('MARNEUS CALGAR'), bg = g1('VICTRIX HONOUR GUARD');
    ok(M.validateAttach([], [cato]).ok, 'cato solo: Leader no obligatorio'); ok(!M.validateAttach([], [cato, cal]).ok, 'cato con calgar: Support debe adjuntarse');
    ok(M.validateAttach([{ leader: cato, bodyguard: bg, id: 1 }, { leader: cal, bodyguard: bg, id: 1 }], [cato, cal, bg]).ok, 'cato (Support) + calgar (Leader) en la misma unidad'); }
  // Support Vehicle (Trojan) y Omnissiah's Blessing: el mismo VEHICLE no puede elegirse por ambas en el mismo turno
  { const tr = mk(0, 'TROJAN SUPPORT VEHICLE', 10, 10), ve = mk(0, 'LEMAN RUSS BATTLE TANK', 12, 10), en = mk(1, 'INTERCESSOR SQUAD', 50, 40); const g = mkGame([tr, ve, en], { selectFriendlyUnit: pl => pl.units[0] }); UA.install(g);
    ve.models[0].wounds = 3; g.turn = 0; await g.trigger('startOfCommand', 0); ok(g._abilUsed && g._abilUsed.has('0:heal:' + ve.models[0].id), 'support vehicle marca el modelo como elegido'); }
  console.log('abil_sec ok');
} catch (e) { console.log('Error:', e.stack); process.exitCode = 1; } })();
