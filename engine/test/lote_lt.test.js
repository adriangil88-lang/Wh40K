// Lote LT: gate nearModel (Lost To Rage: «a menos que esté a ≤12" de un modelo CHAPLAIN»), Dimensional Corridor, Golden Light
const R = require('../roster'), { Game, U } = require('../index'), E = require('../effects'), db = R.loadDB();
const S = require('../stratagems_11e.json'); const arr = Array.isArray(S) ? S : (S.stratagems || Object.values(S).flat());
const ok = (c, m) => { if (!c) throw new Error(m); };
const mk = (o, n, x, y) => { const u = R.makeUnit(db, n, { owner: o }); u.location = 'battlefield'; U.alive(u).forEach((m, i) => { m.x = x + (i % 5) * 1.3; m.y = y + Math.floor(i / 5) * 1.3; m.onBattlefield = true; }); return u; };
(async () => { try {
  const a = mk(0, 'INTERCESSOR SQUAD', 10, 10), chap = mk(0, 'CHAPLAIN', 18, 10), far = mk(0, 'CHAPLAIN', 55, 40), en = mk(1, 'INTERCESSOR SQUAD', 40, 10);
  const g = new Game({ units: [a, chap, far, en], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 3, stratagems: [] }); g.notify = async () => {}; g.ask = async (k, p, pl, f) => f();
  const run = (name, tgt) => { const c = arr.find(x => x.name === name); const p = E.parseEffect(c.effect); ok(p.ops.length && !p.unparsed.length, 'parse ' + name); const eff = { stratagem: name, player: 0, target: tgt, round: 1, turn: 1, phase: 'fight', ops: p.ops.map(o => ({ ...o })), duration: 'phase', undo: [] }; (g.activeEffects ||= []).push(eff); E.applyOps(g, eff); return eff; };
  ok(U.unitKeywords(chap).has('CHAPLAIN'), 'la unidad CHAPLAIN lleva la palabra clave');
  let eff = run('Lost To Rage', a); ok(!eff.ops.some(o => o.abil === 'HAZARDOUS'), 'con CHAPLAIN a ≤12" no hay HAZARDOUS');
  chap.models.forEach(m => { m.x = 55; m.y = 40; }); eff = run('Lost To Rage', a); ok(eff.ops.some(o => o.abil === 'HAZARDOUS'), 'sin CHAPLAIN cerca sí hay HAZARDOUS');
  g.tf(a).noCharge = true; run('Dimensional Corridor', a); ok(g.tf(a).noCharge === false, 'Dimensional Corridor: elegible para cargar');
  console.log('lote_lt OK');
} catch (e) { console.error('FALLA', e.message); process.exit(1); } })();
