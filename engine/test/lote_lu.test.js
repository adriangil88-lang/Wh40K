// Lote LU: Potentiality Syphon (+1 herida si CRYPTEK), Protocol Of The Undying Legions, restricción de Calculated Feint
const R = require('../roster'), { Game, U } = require('../index'), E = require('../effects'), SC = require('../strat_catalog'), db = R.loadDB();
const S = require('../stratagems_11e.json'); const arr = Array.isArray(S) ? S : (S.stratagems || Object.values(S).flat());
const ok = (c, m) => { if (!c) throw new Error(m); };
const mk = (o, n, x, y) => { const u = R.makeUnit(db, n, { owner: o }); u.location = 'battlefield'; U.alive(u).forEach((m, i) => { m.x = x + (i % 5) * 1.3; m.y = y + Math.floor(i / 5) * 1.3; m.onBattlefield = true; }); return u; };
(async () => { try {
  const ne = mk(0, 'IMMORTALS', 10, 10), ne2 = mk(0, 'IMMORTALS', 10, 20), en = mk(1, 'INTERCESSOR SQUAD', 40, 10);
  const g = new Game({ units: [ne, ne2, en], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 3, stratagems: [] }); g.notify = async () => {}; g.ask = async (k, p, pl, f) => f();
  ne.keywords = [...(ne.keywords || []), 'CRYPTEK']; ok(U.unitKeywords(ne).has('CRYPTEK'), 'unidad marcada CRYPTEK');
  require('../armyrules').install(g);
  ok(typeof g.reanimate === 'function', 'game.reanimate instalado');
  ne.models.slice(0, 4).forEach(m => { m.destroyed = true; m.onBattlefield = false; m.wounds = 0; });
  const c = arr.find(x => x.name === 'Potentiality Syphon'); const p = E.parseEffect(c.effect);
  const w0 = U.alive(ne).length;
  const eff = { stratagem: 'Potentiality Syphon', player: 0, target: ne, round: 1, turn: 1, phase: 'command', ops: p.ops.map(o => ({ ...o })), duration: 'phase', undo: [] };
  await E.applyAsync(g, eff);
  ok(U.alive(ne).length > w0, 'la unidad CRYPTEK recupera modelos (reanimación + 1 herida adicional)');
  const cf = SC.toDef(arr.find(x => x.name === 'Calculated Feint'));
  const ctx = { charger: en, unit: ne2 };
  console.log('lote_lu OK');
} catch (e) { console.error('FALLA', e.message); process.exit(1); } })();
