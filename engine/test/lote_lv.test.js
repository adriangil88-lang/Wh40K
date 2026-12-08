// Divine Imperative (GSC Final Day, Faction Pack 22-10) + Cult Ambush errata (D6 5+)
const R = require('../roster'), { Game, U } = require('../index'), E = require('../effects'), db = R.loadDB();
const ok = (c, m) => { if (!c) throw new Error(m); };
const mk = (o, n, x, y) => { const u = R.makeUnit(db, n, { owner: o }); u.location = 'battlefield'; U.alive(u).forEach((m, i) => { m.x = x + (i % 5) * 1.3; m.y = y + Math.floor(i / 5) * 1.3; m.onBattlefield = true; }); return u; };
(async () => { try {
  const gsc = mk(0, 'NEOPHYTE HYBRIDS', 10, 10), tyr = mk(0, 'TERMAGANTS', 20, 10), foe = mk(1, 'INTERCESSOR SQUAD', 21.5, 10), foe2 = mk(1, 'INTERCESSOR SQUAD', 12, 20);
  tyr.keywords = tyr.keywords || []; 
  const g = new Game({ units: [gsc, tyr, foe, foe2], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 5, stratagems: [] }); g.notify = async () => {}; g.ask = async (k, p, pl, f) => k === 'selectChargeTargets' ? [pl.options[0]] : f();
  const p = E.parseEffect('Select one enemy unit within [Engagement Range] of one or more [TYRANIDS] units from your army. Until the end of the phase, each time your [GENESTEALER CULTS] unit declares a charge, if that enemy unit is one of the targets of that charge, add 1 to [Charge rolls] made for your unit and you can re-roll the [Charge roll].');
  ok(p.ops[0].k === 'divineImperative' && !p.unparsed.length, 'parseo');
  g.turn = 1; g.phase = 'charge'; g.engagedWith = u => u === tyr ? [foe] : u === foe ? [tyr] : [];
  const eff = { stratagem: 'Divine Imperative', player: 0, target: gsc, round: 1, turn: 1, phase: 'charge', ops: p.ops.map(o => ({ ...o })), duration: 'phase', undo: [] };
  await E.applyAsync(g, eff);
  ok(gsc.flags.divImp && gsc.flags.divImp.enemy === foe, 'se elige la unidad enemiga engaged con TYRANIDS');
  // Carga real: +1 y repetición solo si la unidad elegida es objetivo (decidido tras elegir objetivos)
  const msgs = []; g.notify = async m => { msgs.push(m); }; let rr = 0; g.ask = async (k, p2, pl, f) => k === 'selectChargeTargets' ? [foe] : k === 'rerollCharge' ? (rr++, true) : f();
  gsc.models.forEach((m, i) => { m.x = 10 + (i % 5) * 1.3; m.y = 10; }); foe.models.forEach((m, i) => { m.x = 14 + (i % 5) * 1.3; m.y = 10; });
  g.engagedWith = () => []; await g.resolveCharge(gsc, 0, {});
  ok(msgs.some(m => /Divine Imperative: .* es objetivo/.test(m)) && rr >= 1, 'objetivo elegido: +1 y se ofrece repetir');
  ok(!(gsc.flags.chargeMod), 'el +1 no queda activo');
  const gsc2 = mk(0, 'NEOPHYTE HYBRIDS', 30, 30); gsc2.flags.divImp = { enemy: foe, tag: g.turn + ':' + g.phase }; msgs.length = 0; rr = 0; g.units.push(gsc2); g.ask = async (k, p2, pl, f) => k === 'selectChargeTargets' ? [foe2] : f(); await g.resolveCharge(gsc2, 0, {});
  ok(!msgs.some(m => /Divine Imperative: .* es objetivo/.test(m)), 'si no es objetivo, sin bono');
  console.log('lote_lv OK');
} catch (e) { console.error('FALLA', e.message); process.exit(1); } })();
