// Veterans of the Long War · Focus of Hatred / Endless Ire (texto literal Wahapedia 11e)
const R = require('../roster'), { Game, U } = require('../index'), E = require('../effects'), db = R.loadDB();
const mk = (o, n, x, y) => { const u = R.makeUnit(db, n, { owner: o }); u.location = 'battlefield'; U.alive(u).forEach((m, i) => { m.x = x + (i % 5) * 1.3; m.y = y + Math.floor(i / 5) * 1.3; m.onBattlefield = true; }); return u; };
const ok = (c, m) => { if (!c) throw new Error(m); };
(async () => { try {
  const cs = mk(0, 'LEGIONARIES', 10, 10), cs2 = mk(0, 'LEGIONARIES', 12, 20), en = mk(1, 'INTERCESSOR SQUAD', 20, 10), en2 = mk(1, 'INTERCESSOR SQUAD', 30, 10);
  const kw = U.unitKeywords(cs); ok(kw.has('HERETIC ASTARTES'), 'Chaos Space Marines son HERETIC ASTARTES: ' + [...kw].join(','));
  const g = new Game({ units: [cs, cs2, en, en2], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 3, stratagems: [] }); g.notify = async () => {}; g.players[0].detachment = 'Veterans of the Long War';
  g.askFn = async (k, p, pl, d) => k === 'selectEnemyUnit' ? pl.units[1] : d(); require('../detrules').install(g);
  await g.trigger('startOfCommand', 0);
  const a1 = { S: 4, AP: 0, D: 1, skill: 3 }, a2 = { S: 4, AP: 0, D: 1, skill: 3 };
  E.modifyAttack(g, cs2, en2, { name: 'x', abilities: [] }, a1, false, cs2.models[0]); E.modifyAttack(g, cs2, en, { name: 'x', abilities: [] }, a2, false, cs2.models[0]);
  ok(a1.rrHit === 'all', 'repite el impacto contra el focus of hatred: ' + a1.rrHit); ok(!a2.rrHit, 'no contra otra unidad');
  // los modelos DAMNED quedan excluidos
  const dm = mk(0, 'LEGIONARIES', 14, 30); dm.keywords = [...(dm.keywords || []), 'DAMNED']; U.alive(dm).forEach(m => { m.keywords = [...(m.keywords || []), 'DAMNED']; });
  const a3 = { S: 4, AP: 0, D: 1, skill: 3 }; E.modifyAttack(g, dm, en2, { name: 'x', abilities: [] }, a3, false, dm.models[0]); ok(!a3.rrHit, 'DAMNED excluidos');
  // Endless Ire: un segundo focus of hatred
  const S = require('../stratagems_11e.json'); const r = E.parseEffect(S.find(s => s.name === 'Endless Ire').effect); ok(!r.unparsed.length, 'parse Endless Ire');
  console.log('focushatred ok');
} catch (e) { console.error(e); process.exit(1); } })();
