// Hunting Warpack · Scenting Fear (v1.7): cada WAR DOG elige una enemiga visible a ≤24" → scented (+3" detección)
const R = require('../roster'), { Game, U } = require('../index'), D = require('../detrules'), db = R.loadDB();
const mk = (o, n, x, y) => { const u = R.makeUnit(db, n, { owner: o }); u.location = 'battlefield'; U.alive(u).forEach((m, i) => { m.x = x + (i % 5) * 1.3; m.y = y + Math.floor(i / 5) * 1.3; m.onBattlefield = true; }); return u; };
const ok = (c, m) => { if (!c) throw new Error(m); };
(async () => { try {
  const wd = mk(0, 'INTERCESSOR SQUAD', 10, 10); wd.keywords = [...(wd.keywords || []), 'WAR DOG']; U.alive(wd).forEach(m => { m.keywords = [...(m.keywords || []), 'WAR DOG']; });
  const mid = mk(1, 'INTERCESSOR SQUAD', 30, 10), far = mk(1, 'INTERCESSOR SQUAD', 55, 10);
  const g = new Game({ units: [wd, mid, far], scenario: { areas: [], objectives: [], board: { w: 70, h: 44 } }, seed: 3, stratagems: [] }); g.notify = async () => {}; g.players[0].detachment = 'Hunting Warpack';
  let offered = null; g.ask = async (k, p, pl, d) => { if (k === 'selectEnemyUnit') { offered = pl.units; return pl.units[0]; } return d(); };
  D.install(g); await g.trigger('startOfBattle'); g.phase = 'shooting'; await g.trigger('startOfShooting', 0);
  ok(offered && offered.length === 1 && offered[0] === mid, 'solo la enemiga a ≤24" (20" aquí) es elegible, no la de 45"');
  const eff = (g.activeEffects || []).find(e => e.target === mid && /scented/.test(e.stratagem)); ok(eff && eff.ops.some(o => o.k === 'unit.detection' && o.n === 3), '+3" de detección en la scented');
  ok(!(g.activeEffects || []).some(e => e.target === far && /scented/.test(e.stratagem)), 'la lejana no');
  const d0 = (mid.models[0].mods.detectionRange ?? 15); ok(d0 === 18, '+3" mientras dura: ' + d0);
  await g.trigger('endOfPhase'); ok((mid.models[0].mods.detectionRange ?? 15) === 15, 'Core Rules 11e: sin duración indicada solo dura la fase en que se dio (fin de la fase de Disparo)');
  console.log('scenting_fear ok');
} catch (e) { console.error(e); process.exit(1); } })();
