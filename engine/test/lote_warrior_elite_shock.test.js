// FAQ v1.7: una unidad Kasrkin en battle-shock puede usar Warrior Elite para seleccionar una Orden.
const assert = require('assert'); const { Game, U } = require('../index'); const R = require('../roster');
(async () => { const db = R.loadDB(); const ka = R.makeUnit(db, 'KASRKIN', { owner: 0, count: 5 }); ka.location = 'battlefield'; U.alive(ka).forEach((m, i) => { m.x = 40 + i; m.y = 20; }); ka.battleShocked = true;
  const en = R.makeUnit(db, 'INTERCESSOR SQUAD', { owner: 1, count: 5 }); en.location = 'battlefield'; U.alive(en).forEach((m, i) => { m.x = 10 + i; m.y = 20; });
  const g = new Game({ units: [ka, en], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 5, stratagems: [] }); const msgs = []; g.notify = async m => { msgs.push(m); };
  g.askFn = async (k, p, pl, d) => k === 'issueOrder' ? 'Take Aim!' : d(); require('../armyrules').install(g); g.round = 1; g.turn = 1; g.phase = 'command'; await g.trigger('startOfCommand', 0);
  assert(msgs.some(m => /Warrior Elite: KASRKIN/.test(m)), 'battle-shocked Kasrkin usa Warrior Elite'); console.log('warrior elite shock ok'); })().catch(e => { console.error(e); process.exit(1); });
