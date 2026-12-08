// army.revenge: ventajas de ataque contra la unidad enemiga indicada por ctx.attacker, hasta el final de la batalla
const R = require('../roster'), { Game, U } = require('../index'), E = require('../effects'), db = R.loadDB();
const ok = (c, m) => { if (!c) throw new Error(m); };
const mk = (o, n, x, y) => { const u = R.makeUnit(db, n, { owner: o }); u.location = 'battlefield'; U.alive(u).forEach((m, i) => { m.x = x + (i % 5) * 1.3; m.y = y + Math.floor(i / 5) * 1.3; m.onBattlefield = true; }); return u; };
(async () => { try {
  const a1 = mk(0, 'HORMAGAUNTS', 10, 10), a2 = mk(0, 'TERMAGANTS', 10, 20), foe = mk(1, 'INTERCESSOR SQUAD', 40, 10), other = mk(1, 'INTERCESSOR SQUAD', 40, 30);
  const g = new Game({ units: [a1, a2, foe, other], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 3, stratagems: [] }); g.notify = async () => {}; g.ask = async (k, p, pl, f) => f();
  const parsed = E.parseEffect('Until the end of the battle, each time a friendly [TYRANIDS] model makes an attack that targets the enemy unit that just destroyed your [HARVESTER] unit, add 1 to the [Wound roll].');
  ok(parsed.ops.length === 1 && parsed.ops[0].k === 'army.revenge', 'parseo de army.revenge');
  const eff = { ctx: { attacker: foe }, stratagem: 'Broodguard Impulse', player: 0, target: a1, round: 1, turn: 1, phase: 'shooting', ops: parsed.ops.map(o => ({ ...o })), duration: 'battle', undo: [] };
  (g.activeEffects ||= []).push(eff); E.applyOps(g, eff); await E.applyAsync(g, eff);
  const atk = (att, tgt) => { const a = { S: 4, AP: 0, D: 1, skill: 3 }; E.modifyAttack(g, att, tgt, { name: 'x', abilities: [] }, a, false, att.models[0]); return a; };
  ok(atk(a1, foe).woundMod === 1 && atk(a2, foe).woundMod === 1, '+1 a herir contra la unidad indicada (todas las unidades TYRANIDS)');
  ok(!atk(a1, other).woundMod, 'sin ventaja contra otra unidad');
  console.log('lote_army_revenge OK');
} catch (e) { console.error('FALLA', e.message); process.exit(1); } })();
