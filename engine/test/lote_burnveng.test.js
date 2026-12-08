// Burning Vengeance (Forgefathers Seekers): la unidad embarcada desembarca y dispara solo al atacante
const assert = require('assert'), R = require('../roster'), { Game, U, strat } = require('../index'), db = R.loadDB();
(async () => { try {
  const C = require('../strat_catalog'), S = require('../stratagems_11e.json');
  const D = C.toDef(S.find(s => s.name === 'Burning Vengeance' && s.detachment === 'Forgefathers Seekers'));
  assert.deepStrictEqual(D.windows, ['shooting.afterShot']);
  const rh = R.makeUnit(db, 'RHINO', { owner: 0, count: 1 }); rh.location = 'battlefield'; rh.models[0].x = 20; rh.models[0].y = 20;
  const inf = R.makeUnit(db, 'INTERCESSOR SQUAD', { owner: 0, count: 5 }); const foe = R.makeUnit(db, 'INTERCESSOR SQUAD', { owner: 1, count: 5 }); foe.location = 'battlefield'; U.alive(foe).forEach((m, i) => { m.x = 35; m.y = 20 + i * 1.3; });
  const g = new Game({ units: [rh, inf, foe], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 3, stratagems: [...strat.core, D] }); g.notify = async () => {};
  await g.embark(inf, rh);
  assert.deepStrictEqual(D.targets(g, 0, { attacker: foe, active: 1, window: 'shooting.afterShot' }), [], 'el Rhino no fue objetivo');
  (rh.flags.attackedBy ||= new Map()).set(foe, g.turn + ':' + g.phase);
  assert.deepStrictEqual(D.targets(g, 0, { attacker: foe, active: 1, window: 'shooting.afterShot' }), [inf], 'unidad embarcada en el Rhino objetivo');
  const seen = []; g.disembarkMove = async () => { seen.push('dis'); return true; }; g.shoot = async (u, t, o) => { seen.push('shoot:' + (o.onlyTarget === foe)); };
  g.ask = async (k, p, pl, d) => d(); g.players[0].cp = 2;
  assert(await D.apply(g, 0, inf, { attacker: foe, active: 1 }), 'apply'); assert.deepStrictEqual(seen.slice(0, 2), ['dis', 'shoot:true']);
  console.log('burning vengeance OK');
} catch (e) { console.error('FALLA', e.stack || e.message); process.exit(1); } })();
