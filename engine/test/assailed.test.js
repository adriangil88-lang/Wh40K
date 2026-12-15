// Persecution Prospect · Assailed From Every Angle (v1.7): solo HERNKYN tienen Guerrilla Adepts → assailed; LEAGUES OF VOTANN ranged vs assailed: [IGNORES COVER]
const assert = require('assert'); const { Game, U } = require('../index'); const R = require('../roster'), E = require('../effects');
(async () => { const db = R.loadDB();
  const hk = R.makeUnit(db, 'HERNKYN YAEGIRS', { owner: 0 }), other = R.makeUnit(db, 'HEARTHKYN WARRIORS', { owner: 0 }), en = R.makeUnit(db, 'INTERCESSOR SQUAD', { owner: 1, count: 5 }), en2 = R.makeUnit(db, 'INTERCESSOR SQUAD', { owner: 1, count: 5 });
  for (const [u, x] of [[hk, 10], [other, 14], [en, 30], [en2, 36]]) { u.location = 'battlefield'; U.alive(u).forEach((m, i) => { m.x = x + (i % 5) * 1.3; m.y = 10; m.onBattlefield = true; }); }
  assert(U.unitKeywords(hk).has('HERNKYN') && U.unitKeywords(other).has('LEAGUES OF VOTANN'), 'keywords');
  const g = new Game({ units: [hk, other, en, en2], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 5, stratagems: [] }); g.notify = async () => {};
  g.players[0].detachment = 'Persecution Prospect'; g.ask = async (k, p, pl, d) => k === 'selectGuerrillaTarget' ? pl.options[1] : d(); g.unitWithin = () => false; g.areaPred = () => () => false; require('../armyrules').install(g); await g.trigger('startOfBattle');
  const ic = u => [(en2._icf || []).some(f => f(u)), (en._icf || []).some(f => f(u))];
  hk.flags.hitUnits = new Set([en, en2]); await g.trigger('afterShooting', other, 'ranged'); assert(!en._assailed && !en2._assailed, 'solo HERNKYN dispara Guerrilla Adepts');
  await g.trigger('afterShooting', hk, 'ranged'); assert(en2._assailed && !en._assailed, 'HERNKYN: la unidad elegida entre las alcanzadas queda assailed');
  const r = ic(other); assert(r[0] && !r[1], 'LEAGUES OF VOTANN: IGNORES COVER solo contra la assailed: ' + r);
  await g.trigger('endOfPhase'); assert(!en2._assailed && !(en2._icf || []).some(f => f(other)), 'Core Rules 11e: sin duración indicada termina al final de la fase en que se dio');
  console.log('assailed OK');
})().catch(e => { console.error(e); process.exit(1); });
