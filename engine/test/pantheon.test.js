const assert = require('assert'); const R = require('../roster'); const { Game, strat, U } = require('../index'); const db = R.loadDB();
(async () => {
  const mon = (() => { for (const d of db) { if (!/^(TRANSCENDENT C'TAN|C'TAN SHARD)/i.test(d.name)) continue; try { const u = R.makeUnit(db, d.name, { owner: 0, count: 1 }); u.keywords = u.keywords || []; const k = U.unitKeywords(u); if (k.has('MONSTER')) { k.has('NECRONS') || u.models.forEach(m => m.keywords.push('NECRONS')); return u; } } catch (e) { /* siguiente */ } } return null; })();
  if (!mon) { console.log('pantheon tests SKIP (sin MONSTER Necrons en la base)'); return; }
  const foe = R.makeUnit(db, 'Intercessor Squad', { owner: 1, count: 5 }), far = R.makeUnit(db, 'Intercessor Squad', { owner: 1, count: 5 });
  mon.models.forEach((m, i) => { m.x = 10; m.y = 10 + i * 2; }); foe.models.forEach((m, i) => { m.x = 14; m.y = 10 + i * 1.3; }); far.models.forEach((m, i) => { m.x = 40; m.y = 10 + i * 1.3; });
  const g = new Game({ units: [mon, foe, far], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 3, stratagems: strat.core, notify: async () => { }, ask: async (k, p, pl, d) => d() });
  g.players[0].detachment = 'Pantheon of Woe'; for (const u of g.units) u.location = 'battlefield'; g._init = true; g.initDefaults();
  require('../detrules').install(g); await g.trigger('startOfBattle'); await g.trigger('startOfCommand', 0);
  assert.strictEqual(!!foe.flags.unravelling, true, 'enemigo a ≤6" queda unravelling'); assert.strictEqual(!!far.flags.unravelling, false, 'enemigo lejano no');
  console.log('pantheon tests OK');
})().catch(e => { console.error(e); process.exit(1); });
