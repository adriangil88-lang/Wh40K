const assert = require('assert');
const U_ = require('../unit');
const R = require('../roster'); const db = R.loadDB(); const UA = require('../unitabil');
const find = re => { for (const d of db) { const ab = ((d.rules && d.rules.abilities) || []).find(a => re.test(String(a.text).replace(/\s+/g, ' '))); if (ab) return d.name; } };
let name = find(/^at the start of your command phase, if this model is on the battlefield, you gain 1 ?cp/i);
if (!name) { name = 'INTERCESSOR SQUAD'; db.find(d => d.name === name).rules.abilities.push({ name: 'Test', text: 'At the start of your Command phase, if this model is on the battlefield, you gain 1CP.' }); }   // v1.7: ya ninguna ficha lo tiene; se inyecta para probar la mecánica
const u = R.makeUnit(db, name, { owner: 0 }); u.location = 'battlefield';
const hooks = {}; const notes = [];
const g = { on(ev, fn) { (hooks[ev] ||= []).push(fn); }, units: [u], activeEffects: [], round: 1, turn: 0, phase: '', players: [{ cp: 0 }, { cp: 0 }], notify: async m => notes.push(m), scenario: { objectives: [] } };
UA.install(g);
(async () => {
  assert((hooks.startOfCommand || []).length >= 1);
  for (const f of hooks.startOfCommand) await f(g, 0);
  assert.strictEqual(g.players[0].cp, 1);
  for (const f of hooks.startOfCommand) await f(g, 1);   // turno del rival: no
  assert.strictEqual(g.players[0].cp, 1);
  console.log('unitabil timed OK');
})();
// curación de vehículos cercanos (Atlas Recovery Vehicle) y Third Eye (Navigator)
(async () => {
  const names = db.map(d => d.name);
  const atlas = R.makeUnit(db, 'ATLAS RECOVERY VEHICLE', { owner: 0 }), tank = R.makeUnit(db, names.find(n => /^LEMAN RUSS/.test(n)), { owner: 0 });
  for (const u of [atlas, tank]) { u.location = 'battlefield'; U_.alive(u).forEach((m, i) => { m.onBattlefield = true; m.x = 10 + (u === tank ? 2 : 0); m.y = 10; m.z = 0; }); }
  U_.alive(tank)[0].wounds = 1;
  const hk = {}; const g2 = { on(ev, fn) { (hk[ev] ||= []).push(fn); }, units: [atlas, tank], activeEffects: [], turn: 1, players: [{ cp: 0 }, { cp: 0 }], notify: async () => {}, ask: async (k, p, pl, d) => d(), dice: { expr: () => 3 }, scenario: { objectives: [] } };
  UA.install(g2);
  assert((hk.endOfPhase || []).length >= 1, 'hook de final de Movimiento');
  for (const f of hk.endOfPhase) await f(g2, 'movement', 0);
  assert.strictEqual(U_.alive(tank)[0].wounds, 4, 'curó D3(=3)');
  for (const f of hk.endOfPhase) await f(g2, 'movement', 0);
  assert.strictEqual(U_.alive(tank)[0].wounds, 4, 'una vez por turno / ya al máximo');
  console.log('unitabil heal OK');
})().catch(e => { console.error(e); process.exit(1); });
