// Lote LR: Kill Shot, The Spoor Of Frailty, Cosmic Storm, Rapid Regeneration (Synapse)
const R = require('../roster'), { Game, U } = require('../index'), E = require('../effects'), db = R.loadDB();
const S = require('../stratagems_11e.json'); const arr = Array.isArray(S) ? S : (S.stratagems || Object.values(S).flat());
const ok = (c, m) => { if (!c) throw new Error(m); };
const mk = (o, n, x, y) => { const u = R.makeUnit(db, n, { owner: o }); u.location = 'battlefield'; U.alive(u).forEach((m, i) => { m.x = x + (i % 5) * 1.3; m.y = y + Math.floor(i / 5) * 1.3; m.onBattlefield = true; }); return u; };
(async () => { try {
  const a = mk(0, 'INTERCESSOR SQUAD', 10, 10), veh = mk(1, 'LAND RAIDER', 40, 10), inf = mk(1, 'INTERCESSOR SQUAD', 40, 30);
  const g = new Game({ units: [a, veh, inf], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 3, stratagems: [] }); g.notify = async () => {}; g.ask = async (k, p, pl, f) => f();
  const run = async name => { const c = arr.find(x => x.name === name); const p = E.parseEffect(c.effect); ok(p.ops.length && !p.unparsed.length, 'parse ' + name); const eff = { stratagem: name, player: 0, target: a, round: 1, turn: 1, phase: 'shooting', ops: p.ops.map(o => ({ ...o })), duration: 'phase', undo: [] }; (g.activeEffects ||= []).push(eff); E.applyOps(g, eff); await E.applyAsync(g, eff); return eff; };
  const atk = (tgt, w = { name: 'x', abilities: [] }) => { const x = { S: 4, AP: 0, D: 1, skill: 3 }; E.modifyAttack(g, a, tgt, w, x, false, a.models[0]); return x; };
  await run('Kill Shot');
  ok(atk(veh).rrWound === 1, 'Kill Shot: relanza 1 contra VEHICLE'); ok(!atk(inf).rrWound, 'Kill Shot: no contra infantería');
  veh.models[0].wounds = Math.max(1, veh.models[0].wounds - 1); ok(atk(veh).rrWound === 'all', 'Kill Shot: relanza cualquier herida si el objetivo está por debajo de su Starting Strength');
  inf.models.slice(0, 3).forEach(m => { m.destroyed = true; m.onBattlefield = false; });
  await run('The Spoor Of Frailty'); ok(atk(inf).hitMod === 1, 'Spoor: +1 a impactar contra unidad por debajo de Starting Strength'); 
  console.log('lote_lr OK');
} catch (e) { console.error('FALLA', e.message); process.exit(1); } })();
