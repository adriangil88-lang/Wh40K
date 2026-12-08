const assert = require('assert'); const { Game, strat, U } = require('../index'); const E = require('../effects'); const S = require('../stratagems_11e.json'); const T = require('../terrain'); const B = require('../boarding');
const P = { M: 6, T: 4, Sv: 7, InSv: null, W: 2, Ld: 6, OC: 1 };
const mk = (o, x, n, kw) => U.mkUnit({ owner: o, name: kw.join(' ') + o, keywords: ['INFANTRY', ...kw], models: Array.from({ length: n }, (_, i) => U.mkModel({ prof: { ...P }, x, y: 9 + i * 1.2, r: 0.6, keywords: ['INFANTRY', ...kw], weapons: [] })) });
(async () => {
  const a = mk(0, 19, 2, ['KROOTOX', 'RIDERS']), b = mk(1, 21.5, 2, ['ORKS']);
  const hatch = { id: 'H1', x1: 20.25, y1: 5, x2: 20.25, y2: 15, open: false };
  const sc = { areas: [], objectives: [], board: { w: 60, h: 44 }, boarding: true, walls: [{ x1: 20.25, y1: 15, x2: 20.25, y2: 30 }], hatchways: [hatch] };
  const wins = []; let prevent = null;
  const g = new Game({ units: [a, b], scenario: sc, seed: 3, stratagems: strat.core, notify: async () => {}, ask: async (k, p, pl, d) => { if (k === 'preventHatchway') return prevent; return d(); } });
  g.offerStratagemWindow = async (w, p, c) => { wins.push([w, c]); };
  g.phase = 'movement'; g.turn = 1;
  assert.strictEqual(g.engagedWith(a).length, 0, 'Hatchway cerrado: no hay Engagement Range');
  const env = g.env(); assert(!T.visible(a.models[0], b.models[0], env), 'Hatchway cerrado bloquea la visibilidad');
  assert(B.moveError(a.models[0], [19, 9], [21.5, 9], sc), 'no se puede atravesar un Hatchway cerrado');
  assert(!g.hatchways().find(h => h.open));
  await g.operateHatchway(a, 0, hatch);
  assert(hatch.open, 'Hatchway abierto');
  assert(wins.some(w => w[0] === 'hatchway.opened' && w[1].hatchway === hatch), 'ventana hatchway.opened');
  assert(g.engagedWith(a).includes(b), 'Hatchway abierto: Engagement Range a 2"');
  assert(T.visible(a.models[0], b.models[0], env), 'Hatchway abierto: visible');
  assert(!B.moveError(a.models[0], [19, 9], [23, 9], sc), 'se puede cruzar un Hatchway abierto');
  assert(B.moveError(a.models[0], [19, 9], [20.25, 9], sc), 'no se puede terminar en medio de un Hatchway abierto');
  assert(B.unitsWhollyOpposite(a, b, hatch));
  // Brute Force
  const bf = S.find(s => s.name === 'Brute Force'); const r = E.parseEffect(bf.effect);
  let n = 0; const g2 = g; g2.dice.d6 = () => 5; const w0 = b.models.reduce((s, m) => s + m.wounds, 0);
  await E.applyAsync(g, { ops: r.ops.map(o => ({ ...o })), target: a, player: 0, stratagem: 'Brute Force', undo: [], ctx: { hatchway: hatch, unit: a } });
  assert(b.models.reduce((s, m) => s + m.wounds, 0) > w0 || b.models.some(m => m.destroyed), '5+: 2 heridas mortales');
  // Responsive Volley
  const rv = E.parseEffect(S.find(s => s.name === 'Responsive Volley').effect); const n0 = (g.activeEffects || []).length;
  await E.applyAsync(g, { ops: rv.ops.map(o => ({ ...o })), target: a, player: 0, stratagem: 'Responsive Volley', undo: [], ctx: { hatchway: hatch, unit: a } });
  assert((g.activeEffects || []).length > n0, 'efecto de crítico registrado');
  // cerrar: no si hay modelos de la misma unidad a ambos lados
  a.models[1].x = 21.5; assert.strictEqual(await g.closeHatch(hatch, 0), false); assert(hatch.open);
  a.models[1].x = 19; assert.strictEqual(await g.closeHatch(hatch, 0), true); assert(!hatch.open);
  console.log('boarding OK');
})().catch(e => { console.error(e); process.exit(1); });
