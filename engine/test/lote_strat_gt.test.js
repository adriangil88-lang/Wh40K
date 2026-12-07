// Estratagemas del backlog (lote GT): Inspired Command / Snap To It, Transcendent Cogitation, Incantation Of The Iron Soul
const R = require('../roster'), { Game, U } = require('../index'), E = require('../effects'), UA = require('../unitabil'), db = R.loadDB();
const mk = (o, n, x, y) => { const u = R.makeUnit(db, n, { owner: o }); u.location = 'battlefield'; U.alive(u).forEach((m, i) => { m.x = x + (i % 5) * 1.3; m.y = y + Math.floor(i / 5) * 1.3; m.onBattlefield = true; }); return u; };
const ok = (c, m) => { if (!c) throw new Error(m); };
(async () => { try {
  // Inspired Command: el OFFICER emite una Orden fuera de la fase de Mando
  { const ya = mk(0, 'COMMISSAR YARRICK', 10, 10), am = mk(0, 'CADIAN SHOCK TROOPS', 14, 10), en = mk(1, 'INTERCESSOR SQUAD', 50, 40);
    const g = new Game({ units: [ya, am, en], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 3, stratagems: [] }); g.notify = async () => {}; g.players[0].detachment = 'Combined Regiment';
    g.askFn = async (k, p, pl, d) => k === 'issueOrder' ? 'Take Aim!' : d(); require('../detrules').install(g); require('../armyrules').install(g); UA.install(g); await g.trigger('startOfBattle');
    const r = E.parseEffect('Your [OFFICER] can issue one Order as if it were your Command phase.'); ok(r.ops.length === 1 && !r.unparsed.length, 'parse inspired');
    await E.applyAsync(g, { ops: r.ops, target: ya, player: 0, stratagem: 'Inspired Command', undo: [], turn: 1 });
    ok(g.activeEffects.some(e => e.target === am && /Take Aim/.test(e.stratagem || '')), 'la unidad recibe la Orden'); }
  // Transcendent Cogitation: Conqueror y Protector activos a la vez
  { const sk = mk(0, 'SKITARII VANGUARD', 10, 10), en = mk(1, 'INTERCESSOR SQUAD', 50, 40);
    const g = new Game({ units: [sk, en], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 3, stratagems: [] }); g.notify = async () => {}; g._IMP = { 'Conqueror Imperative': [{ k: 'atk.mod', scope: 'melee', stat: 'ws', n: 1 }], 'Protector Imperative': [{ k: 'atk.mod', scope: 'ranged', stat: 'bs', n: 1 }] };
    const r = E.parseEffect('Until the start of your next Command phase, the [Conqueror Imperative] and [Protector Imperative] are both active for your unit.'); const n0 = (g.activeEffects || []).length;
    const eff = { ops: r.ops, target: sk, player: 0, stratagem: 'Transcendent Cogitation', undo: [], duration: r.duration, turn: 1 }; (g.activeEffects ||= []).push(eff); E.applyOps(g, eff);
    ok(g.activeEffects.length === n0 + 2, 'efectos de ambos Imperatives'); eff.undo.slice().reverse().forEach(f => f()); ok(!g.activeEffects.some(e => e.stratagem === 'Transcendent Cogitation' && !e.ended && e !== eff), 'se retiran al expirar'); }
  // Incantation Of The Iron Soul: FNP 4+ contra heridas mortales sólo para CULT MECHANICUS
  { const r = E.parseEffect('Until the end of the phase, [CULT MECHANICUS] models in your unit have the [Feel No Pain 4+] ability against [mortal wounds].'); ok(r.ops[0].k === 'unit.fnp' && r.ops[0].vs === 'mortal' && r.ops[0].mkw === 'CULT MECHANICUS' && !r.unparsed.length, 'parse incantation'); }
  // Variantes con palabra clave / «that unit»: los efectos se aplican de verdad
  { const un = mk(0, 'INTERCESSOR SQUAD', 10, 10), en = mk(1, 'INTERCESSOR SQUAD', 50, 40); const g = new Game({ units: [un, en], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 3, stratagems: [] }); g.notify = async () => {};
    const run = t => { const r = E.parseEffect(t); ok(r.ops.length && !r.unparsed.length, 'parse: ' + t); const eff = { ops: r.ops, target: un, player: 0, stratagem: 'T', undo: [], duration: r.duration, turn: 1 }; (g.activeEffects ||= []).push(eff); E.applyOps(g, eff); return eff; };
    const base = un.models[0].prof.InSv; const e1 = run('Until the end of the phase, models in your WORLD EATERS unit have a 5+ invulnerable save.'); ok(un.models[0].prof.InSv === 5, 'invulnerable 5+'); e1.undo.slice().reverse().forEach(f => f()); ok(un.models[0].prof.InSv === base, 'invulnerable se revierte');
    run('Until the end of the turn, your unit is eligible to shoot and declare a charge in turn in which it Fell Back.'); ok(E.eligible(un, 'shoot', 'fellback') || E.eligible(un, 'shoot and declare a charge', 'fellback'), 'elegible tras Fall Back');
    run('Until the end of the phase, Torrent weapons equipped by models in your unit have the DEVASTATING WOUNDS ability'); run('Until the start of your next turn: Attacks that target your unit have -1 to hit rolls.'); run('Until the end of the turn: Your unit\'s ranged attacks have Assault.'); }
  console.log('strat_gt ok');
} catch (e) { console.log('Error:', e.stack); process.exitCode = 1; } })();
