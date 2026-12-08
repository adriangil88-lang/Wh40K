// enemyBS (Symphony Of Suffering) y enemyD6MW (Litany Of The Electromancer)
const R = require('../roster'), { Game, U } = require('../index'), E = require('../effects'), db = R.loadDB();
const ok = (c, m) => { if (!c) throw new Error(m); };
const mk = (o, n, x, y) => { const u = R.makeUnit(db, n, { owner: o }); u.location = 'battlefield'; U.alive(u).forEach((m, i) => { m.x = x + (i % 5) * 1.3; m.y = y + Math.floor(i / 5) * 1.3; m.onBattlefield = true; }); return u; };
(async () => { try {
  const dru = mk(0, 'INCUBI', 10, 10), near = mk(1, 'INTERCESSOR SQUAD', 16, 10), far = mk(1, 'INTERCESSOR SQUAD', 50, 30);
  const g = new Game({ units: [dru, near, far], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 5, stratagems: [] }); g.notify = async () => {}; g.ask = async (k, p, pl, f) => f();
  const p = E.parseEffect('Each enemy unit within 9" of and [visible] to your unit must take a [Battle-shock test], subtracting 1 from that test if your unit is a [HAEMONCULUS COVENS] unit.');
  ok(p.ops[0].k === 'enemyBS' && !p.unparsed.length, 'parseo enemyBS');
  g.dice.twoD6 = () => 2;   // fallo seguro
  const eff = { stratagem: 'Symphony Of Suffering', player: 0, target: dru, round: 1, turn: 1, phase: 'fight', ops: p.ops.map(o => ({ ...o })), duration: 'phase', undo: [] };
  await E.applyAsync(g, eff);
  ok(near.battleShocked, 'la unidad enemiga cercana falla el test y queda en battle-shock');
  ok(!far.battleShocked, 'la unidad lejana no hace el test');
  const mwBefore = U.alive(near).length;
  const eks = E.parseEffect('Roll one D6 for each enemy unit within 6" of one or more [CULT MECHANICUS] models in your unit, adding 1 to the result if that model is an [ELECTRO-PRIEST]. On a 5+, that enemy unit suffers D3 [mortal wounds].');
  ok(eks.ops[0].k === 'enemyD6MW' && !eks.unparsed.length, 'parseo enemyD6MW');
  // ejecución de Litany: +1 solo si el modelo cercano es ELECTRO-PRIEST
  const ex = o => ({ stratagem: 'Litany Of The Electromancer', player: 0, target: o, round: 1, turn: 1, phase: 'shooting', ops: eks.ops.map(x => ({ ...x })), duration: 'phase', undo: [] });
  const ep = mk(0, 'CORPUSCARII ELECTRO-PRIESTS', 10, 10), dom = mk(0, 'TECH-PRIEST DOMINUS', 10, 30), t1 = mk(1, 'INTERCESSOR SQUAD', 16, 10), t2 = mk(1, 'INTERCESSOR SQUAD', 16, 30);
  const g2 = new Game({ units: [ep, dom, t1, t2], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 5, stratagems: [] }); const msgs = []; g2.notify = async m => { msgs.push(m); }; g2.ask = async (k, p, pl, f) => f(); g2.dice.d6 = () => 4;
  const w1 = U.alive(t1).reduce((n, m) => n + m.wounds, 0), w2 = U.alive(t2).reduce((n, m) => n + m.wounds, 0);
  await E.applyAsync(g2, ex(ep)); ok(U.alive(t1).reduce((n, m) => n + m.wounds, 0) < w1, 'con ELECTRO-PRIEST: 4+1=5 → heridas mortales');
  await E.applyAsync(g2, ex(dom)); ok(U.alive(t2).reduce((n, m) => n + m.wounds, 0) === w2, 'sin ELECTRO-PRIEST: 4 → sin efecto');
  console.log('lote_enemy_ops OK');
} catch (e) { console.error('FALLA', e.message); process.exit(1); } })();
