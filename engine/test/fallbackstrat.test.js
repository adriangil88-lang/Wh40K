const assert = require('assert'); const E = require('../effects'); const R = require('../roster'); const { Game, strat, U } = require('../index'); const db = R.loadDB();
(async () => {
  const a = R.makeUnit(db, 'Intercessor Squad', { owner: 0, count: 5 }), b = R.makeUnit(db, 'Battle Sisters Squad', { owner: 1, count: 5 });
  a.models.forEach((m, i) => { m.x = 20; m.y = 10 + i * 1.3 }); b.models.forEach((m, i) => { m.x = 21.5; m.y = 10 + i * 1.3 });
  const asked = []; const g = new Game({ units: [a, b], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 4, stratagems: strat.core, notify: async () => {},
    ask: async (k, p, pl, d) => { asked.push(k); if (k === 'selectMovePoint' || /move/i.test(k)) return d(); return d(); } });
  for (const u of g.units) u.location = 'battlefield'; g._init = true; g.initDefaults();
  const r = E.parseEffect('Your unit can immediately make a Fall Back move of up to 6".'); assert.strictEqual(r.unparsed.length, 0); assert.strictEqual(r.ops[0].type, 'fallback');
  const x0 = a.models.map(m => [m.x, m.y]); let err = null;
  try { await E.applyAsync(g, { target: a, player: 0, ops: r.ops, stratagem: 'FB', ctx: {} }); } catch (e) { err = e; }
  assert(!err, 'no lanza: ' + (err && err.stack.split('\n').slice(0, 3).join(' | '))); console.log('fallback strat OK; preguntas:', [...new Set(asked)].join(','));
})().catch(e => { console.error(e); process.exit(1); });
(async () => {
  const E = require('../effects'), R = require('../roster'), { Game, strat, U } = require('../index'); const db = R.loadDB(); const assert = require('assert');
  const a = R.makeUnit(db, 'Intercessor Squad', { owner: 0, count: 5 }); const g = { activeEffects: [] };
  const r = E.parseEffect('Until the start of your next Command phase, your unit has the SYNAPSE keyword.'); const eff = { target: a, player: 0, ops: r.ops, undo: [], duration: 'nextCommand' }; g.activeEffects.push(eff);
  E.applyOps(g, eff); eff.turn = 1; g.turn = 2; assert(a.models.every(m => m.keywords.includes('SYNAPSE'))); E.expire(g, 'nextCommand', 0); assert(a.models.every(m => !m.keywords.includes('SYNAPSE')), 'la palabra clave temporal se retira');
  const r2 = E.parseEffect('Until the end of the phase, models in your unit have a Save characteristic of 3+.'); const e2 = { target: a, ops: r2.ops, undo: [], duration: 'phase' }; g.activeEffects.push(e2); const sv0 = a.models[0].prof.Sv;
  E.applyOps(g, e2); assert.strictEqual(a.models[0].prof.Sv, 3); E.expire(g, 'phase'); assert.strictEqual(a.models[0].prof.Sv, sv0, 'Sv restaurada'); console.log('kw/Sv temporales OK');
})().catch(e => { console.error(e); process.exit(1); });
