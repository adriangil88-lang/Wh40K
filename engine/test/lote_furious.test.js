// Furious Onslaught: pile-in D3+3" o 6" (CHAPLAIN a 12" / bajo Starting Strength), solo si queda enganchada
const assert = require('assert'), R = require('../roster'), { Game, U } = require('../index'), db = R.loadDB();
(async () => { try {
  const mk = (o, n, x, y) => { const u = R.makeUnit(db, n, { owner: o, count: 5 }); u.location = 'battlefield'; U.alive(u).forEach((m, i) => { m.x = x + (i % 5) * 1.3; m.y = y + Math.floor(i / 5) * 1.3; m.onBattlefield = true; }); return u; };
  const me = mk(0, 'INTERCESSOR SQUAD', 10, 10), foe = mk(1, 'INTERCESSOR SQUAD', 10.5, 11.8), chap = mk(0, 'CHAPLAIN', 20, 10);
  const g = new Game({ units: [me, foe, chap], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 3, stratagems: [] }); g.notify = async () => {}; g.ask = async (k, p, pl, d) => d();
  let spec = null; g.runMove = async (u, p, kind, sp) => { spec = sp; return true; };
  me.flags.pileFO = true; await g.pileIn(me, 0, false);
  assert(spec, 'spec');
  const m0 = me.models[0]; g.dice.expr = () => 2; assert.strictEqual(spec.maxFor(m0), 6, 'con un CHAPLAIN a ≤12": 6"');
  chap.location = 'reserves'; spec = null; await g.pileIn(me, 0, false); assert.strictEqual(spec.maxFor(m0), 5, 'sin CHAPLAIN y a Starting Strength: D3+3 (2+3)');
  me.models[1].destroyed = true; me.models[1].wounds = 0; spec = null; await g.pileIn(me, 0, false); assert.strictEqual(spec.maxFor(m0), 6, 'bajo Starting Strength: 6"');
  console.log('furious onslaught OK');
} catch (e) { console.error('FALLA', e.stack || e.message); process.exit(1); } })();
// Establish Supremacy: ventana al seleccionar consolidación + modo objetivo estando enganchada
(async () => { try {
  const C = require('../strat_catalog'), S = require('../stratagems_11e.json'), { strat } = require('../index');
  const mk = (o, n, x, y) => { const u = R.makeUnit(db, n, { owner: o, count: 5 }); u.location = 'battlefield'; U.alive(u).forEach((m, i) => { m.x = x + (i % 5) * 1.3; m.y = y + Math.floor(i / 5) * 1.3; m.onBattlefield = true; }); return u; };
  const D = C.toDef(S.find(s => s.name === 'Establish Supremacy'));
  const me = mk(0, 'INTERCESSOR SQUAD', 10, 10), foe = mk(1, 'INTERCESSOR SQUAD', 10.5, 11.8);
  const g = new Game({ units: [me, foe], scenario: { areas: [], objectives: [{ id: 'o1', x: 12, y: 10, controller: null }], board: { w: 60, h: 44 } }, seed: 3, stratagems: [...strat.core, D] }); g.notify = async () => {}; g.players[0].cp = 3; g.phase = 'fight'; g.active = 0; g.turn = 1;
  assert(D.windows.includes('fight.consolidateSelected'), 'ventana');
  g.isEntrenched = () => true; assert.deepStrictEqual(D.targets(g, 0, { unit: me, active: 0 }), [me], 'objetivo = la unidad que consolida');
  const seen = []; g.ask = async (k, p, pl, d) => { seen.push(k + ':' + (pl && pl.ability)); return k === 'chooseAbilityOption' ? 'objective' : d(); };
  assert(await D.apply(g, 0, me, { unit: me, active: 0 }), 'apply'); assert.strictEqual(me.flags.consolObjAny, 'Establish Supremacy', 'flag');
  g.engagedWith = () => [foe]; g.runMove = async (u, p, kind, spec, o) => { seen.push('mode:' + o.mode); return true; };
  await g.consolidate(me, 0); assert(seen.includes('mode:objective'), 'modo objetivo aunque esté enganchada: ' + seen.join(','));
  console.log('establish supremacy OK');
} catch (e) { console.error('FALLA', e.stack || e.message); process.exit(1); } })();
