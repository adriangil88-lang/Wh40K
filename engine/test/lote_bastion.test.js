// Bastion Task Force · Interlocking Tactics (texto literal Wahapedia 11e)
const R = require('../roster'), { Game, U } = require('../index'), E = require('../effects'), db = R.loadDB();
const mk = (o, n, x, y) => { const u = R.makeUnit(db, n, { owner: o }); u.location = 'battlefield'; U.alive(u).forEach((m, i) => { m.x = x + (i % 5) * 1.3; m.y = y + Math.floor(i / 5) * 1.3; m.onBattlefield = true; }); return u; };
const ok = (c, m) => { if (!c) throw new Error(m); };
(async () => { try {
  const bl = mk(0, 'INTERCESSOR SQUAD', 10, 10), en = mk(1, 'INTERCESSOR SQUAD', 20, 10), en2 = mk(1, 'INTERCESSOR SQUAD', 30, 10), other = mk(0, 'INTERCESSOR SQUAD', 12, 20);
  ok(U.unitKeywords(bl).has('BATTLELINE') && U.unitKeywords(bl).has('ADEPTUS ASTARTES'), 'Intercessors son ADEPTUS ASTARTES BATTLELINE');
  const g = new Game({ units: [bl, en, en2, other], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 3, stratagems: [] }); g.notify = async () => {}; g.players[0].detachment = 'Bastion Task Force';
  g.askFn = async (k, p, pl, d) => k === 'selectEnemyUnit' ? pl.units[1] : d(); require('../detrules').install(g);
  await g.trigger('startOfBattle');
  ok(E.eligible(bl, 'shoot', 'fellback') && E.eligible(bl, 'declare a charge', 'advanced'), 'BATTLELINE puede disparar/cargar tras Advance/Fall Back');
  bl.flags.hitUnits = new Set([en, en2]); await g.trigger('unitAttacksDone', bl);
  ok(en2.flags.auspexScanned && !en.flags.auspexScanned, 'solo la unidad elegida queda auspex scanned');
  const atk = { S: 4, AP: 0, D: 1, skill: 3 }; E.modifyAttack(g, other, en2, { name: 'x', abilities: [] }, atk, false, other.models[0]);
  ok(atk.rrHit === 'ones', 'ADEPTUS ASTARTES repite impactos de 1 contra la unidad auspex scanned');
  const atk2 = { S: 4, AP: 0, D: 1, skill: 3 }; E.modifyAttack(g, other, en, { name: 'x', abilities: [] }, atk2, false, other.models[0]); ok(!atk2.rrHit, 'no contra otra unidad');
  console.log('bastion ok');
} catch (e) { console.error(e); process.exit(1); } })();
