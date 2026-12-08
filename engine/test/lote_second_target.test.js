// 2.º objetivo «una unidad amiga X a ≤N" de ella» (Blind Screen)
const R = require('../roster'), { Game, U } = require('../index'), SC = require('../strat_catalog'), db = R.loadDB();
const S = require('../stratagems_11e.json'); const arr = Array.isArray(S) ? S : (S.stratagems || Object.values(S).flat());
const ok = (c, m) => { if (!c) throw new Error(m); };
const mk = (o, n, x, y) => { const u = R.makeUnit(db, n, { owner: o }); u.location = 'battlefield'; U.alive(u).forEach((m, i) => { m.x = x + (i % 5) * 1.3; m.y = y + Math.floor(i / 5) * 1.3; m.onBattlefield = true; }); return u; };
(async () => { try {
  const a = mk(0, 'INTERCESSOR SQUAD', 10, 10), pod = mk(0, 'DROP POD', 16, 10), far = mk(0, 'DROP POD', 50, 10), en = mk(1, 'INTERCESSOR SQUAD', 40, 30);
  const g = new Game({ units: [a, pod, far, en], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 3, stratagems: [] }); g.notify = async () => {}; g.ask = async (k, p, pl, f) => k === 'selectFriendlyUnit' ? pl.units.find(u => !u._none) : f();
  const c = arr.find(x => x.name === 'Blind Screen'); const def = SC.toDef(c);
  await def.apply(g, 0, a, { targets: [a], attacker: en });
  const has = u => (g.activeEffects || []).some(e => e.target === u && e.stratagem === def.name);
  ok(has(a), 'efecto en la unidad objetivo'); ok(has(pod), 'efecto también en el DROP POD a ≤9"'); ok(!has(far), 'no en el DROP POD lejano');
  console.log('lote_second_target OK');
} catch (e) { console.error('FALLA', e.message); process.exit(1); } })();
