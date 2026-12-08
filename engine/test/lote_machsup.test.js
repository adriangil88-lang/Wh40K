// Machine Superiority sin aproximaciones: ignora modificadores perjudiciales a características y tiradas
const assert = require('assert'), R = require('../roster'), { Game, U } = require('../index'), E = require('../effects'), db = R.loadDB();
(async () => { try {
  const mk = (o, n, x, y) => { const u = R.makeUnit(db, n, { owner: o }); u.location = 'battlefield'; U.alive(u).forEach((m, i) => { m.x = x + (i % 5) * 1.3; m.y = y + Math.floor(i / 5) * 1.3; m.onBattlefield = true; }); return u; };
  const me = mk(0, 'INTERCESSOR SQUAD', 10, 10), foe = mk(1, 'INTERCESSOR SQUAD', 30, 10);
  const g = new Game({ units: [me, foe], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 3, stratagems: [] }); g.notify = async () => {}; g.ask = async (k, p, pl, d) => d();
  const ops = E.parseEffect('Until the end of the turn, your unit is eligible to shoot in a turn in which it Fell Back and you can ignore any or all modifiers to its characteristics and/or to any roll or test made for it (excluding modifiers to saving throws).').ops;
  assert(ops.some(o => o.k === 'atk.ignoreMods' && o.chars) && ops.some(o => o.flag === 'ignoreAllMods'), 'parseo');
  // modificadores perjudiciales a características: T, Ld, OC, M
  const mk2 = (stat, n) => { const eff = { ops: [{ k: 'unit.stat', stat, n }], target: me, player: 0, stratagem: 'x', undo: [], duration: 'phase', turn: 1 }; g.activeEffects = (g.activeEffects || []); g.activeEffects.push(eff); E.applyOps(g, eff); return eff; };
  const m0 = me.models[0], base = { ...m0.prof };
  mk2('Ld', 2); mk2('OC', -1); mk2('T', -1);
  assert.strictEqual(U.cstat(m0, 'Ld'), base.Ld + 2, 'sin la bandera, Ld empeorado');
  me.flags.ignoreAllMods = true;
  assert.strictEqual(U.cstat(m0, 'Ld'), base.Ld, 'Ld de la hoja de datos'); assert.strictEqual(U.cstat(m0, 'OC'), base.OC, 'OC'); assert.strictEqual(U.cstat(m0, 'T'), base.T, 'T');
  // un modificador beneficioso se conserva
  m0.prof.Ld = base.Ld - 1; assert.strictEqual(U.cstat(m0, 'Ld'), base.Ld - 1, 'Ld mejorado se conserva');
  // atributos de ataque: S/D perjudicados se restauran
  const w = m0.weapons.find(x => x.range !== 'Melee'); const atk = { S: 4, D: 1, AP: 0, skill: 3, hitMod: 0 };
  const ef = { ops: [{ k: 'atk.mod', scope: 'all', stat: 's', n: -1 }, { k: 'atk.ignoreMods', scope: 'all', chars: true, ap: true, hit: true, wound: true, skill: true }], target: me, player: 0, stratagem: 'y', undo: [], duration: 'phase', turn: 1 }; g.activeEffects.push(ef); E.applyOps(g, ef);
  E.modifyAttack(g, me, foe, w, atk, false, m0); assert.strictEqual(atk.S, 4, 'S restaurada');
  console.log('machine superiority OK');
} catch (e) { console.error('FALLA', e.stack || e.message); process.exit(1); } })();
