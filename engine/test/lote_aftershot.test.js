// Evasive Repositioning y similares: el objetivo debe haber perdido una herida / ser objetivo / ser impactado por los ataques de la unidad que disparó
const assert = require('assert'), R = require('../roster'), { Game, U } = require('../index'), db = R.loadDB();
(async () => { try {
  const C = require('../strat_catalog'), S = require('../stratagems_11e.json');
  const mk = (o, n, x, y) => { const u = R.makeUnit(db, n, { owner: o, count: 5 }); u.location = 'battlefield'; U.alive(u).forEach((m, i) => { m.x = x + (i % 5) * 1.3; m.y = y + Math.floor(i / 5) * 1.3; }); return u; };
  const D = C.toDef(S.find(s => s.name === 'Evasive Repositioning'));
  assert.deepStrictEqual(D.windows, ['shooting.afterShot']);
  const a = mk(0, 'INTERCESSOR SQUAD', 10, 10), b = mk(0, 'INTERCESSOR SQUAD', 10, 25), foe = mk(1, 'INTERCESSOR SQUAD', 10, 40);
  const g = new Game({ units: [a, b, foe], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 3, stratagems: [D] });
  foe.flags.woundedUnits = new Set([a]);
  const t = D.targets(g, 0, { attacker: foe, active: 1, window: 'shooting.afterShot' });
  assert(t.includes(a) && !t.includes(b), 'solo la unidad que perdió una herida: ' + t.map(x => x.name));
  console.log('aftershot OK');
} catch (e) { console.error('FALLA', e.stack || e.message); process.exit(1); } })();
