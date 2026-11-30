const assert = require('assert'); const R = require('../roster'); const C = require('../strat_catalog'); const U = require('../unit'); const E = require('../effects');
const db = R.loadDB(); const cat = require('../stratagems_11e.json');
const defs = C.forDetachment(cat, 'Imperial Knights', 'Gate Warden Lance'); const def = defs.find(d => /marshal the defence/i.test(d.name)); assert(def, 'carta');
const mk = o => { const u = R.makeUnit(db, 'Intercessor Squad', { owner: 0, count: 5 }); u.location = 'battlefield'; u.models.forEach((m, i) => { m.x = 10 + o; m.y = 8 + i; m.onBattlefield = true; }); return u; };
const a = mk(0), b = mk(10), c = mk(20); const before = U.alive(a)[0].prof.M;
const asks = [];
const g = { stratUse: [], units: [a, b, c], activeEffects: [], round: 1, turn: 0, phase: 'movement', players: [{ cp: 3 }, { cp: 3 }], dice: { expr: () => 3 }, notify: async m => asks.push(m), ask: async (k, p, pl, d) => { asks.push(k); return k === 'selectFriendlyUnit' ? pl.units.find(u => u === b) || d() : d(); } };
def.targetsBase = () => [a, b, c]; def.canTarget = () => true;
(async () => {
  await def.apply(g, 0, a, { active: 0 });
  const Mof = u => E.effectsOn(g, u, 'unit.stat').length;
  assert(asks.includes('selectFriendlyUnit'), 'pregunta por objetivo adicional');
  assert(g.activeEffects.length >= 2, 'efecto en dos unidades: ' + g.activeEffects.length);
  const tg = g.activeEffects.map(e => e.target); assert(tg.includes(a) && tg.includes(b) && !tg.includes(c));
  console.log('multitarget OK');
})().catch(e => { console.error(e); process.exit(1); });
