const R = require('../roster'), { Game, U } = require('../index'), SC = require('../strat_catalog'), db = R.loadDB();
const S = require('../stratagems_11e.json'); const arr = Array.isArray(S) ? S : (S.stratagems || Object.values(S).flat());
const mk = (o, n, x, y) => { const u = R.makeUnit(db, n, { owner: o }); u.location = 'battlefield'; U.alive(u).forEach((m, i) => { m.x = x + i * 1.3; m.y = y; m.onBattlefield = true; }); return u; };
(async () => { for (const nm of ['Anathema Blademastery', 'Archeotech Munitions', 'Grizzled Killers']) {
  const a = mk(0, 'INTERCESSOR SQUAD', 10, 10), en = mk(1, 'INTERCESSOR SQUAD', 40, 10);
  const g = new Game({ units: [a, en], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 3, stratagems: [] }); let asked = 0; g.notify = async () => {}; g.ask = async (k, p, pl, f) => { if (k === 'chooseAbilityOption') { asked++; return 1; } return f(); };
  const def = SC.toDef(arr.find(x => x.name === nm)); await def.apply(g, 0, a, {}); if (asked !== 1 || !(g.activeEffects || []).length) { console.error('FALLA ALTS', nm, asked); process.exit(1); } } console.log('lote_alts OK'); })();
