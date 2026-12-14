// Biosanctic Broodsurge · Hypermorphic Fury (v1.7): +1 a la carga y, tras cargar, [SUSTAINED HITS 1] cuerpo a cuerpo (ya no +1 A)
const R = require('../roster'), { Game, U } = require('../index'), E = require('../effects'), D = require('../detrules'), db = R.loadDB();
const mk = (o, n, x, y) => { const u = R.makeUnit(db, n, { owner: o }); u.location = 'battlefield'; U.alive(u).forEach((m, i) => { m.x = x + (i % 5) * 1.3; m.y = y; m.onBattlefield = true; }); return u; };
const ok = (c, m) => { if (!c) throw new Error(m); };
(async () => { try {
  const a = mk(0, 'INTERCESSOR SQUAD', 10, 10), en = mk(1, 'INTERCESSOR SQUAD', 12, 10); a.keywords = [...(a.keywords || []), 'ABERRANTS']; U.alive(a).forEach(m => { m.keywords = [...(m.keywords || []), 'ABERRANTS']; });
  const g = new Game({ units: [a, en], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 3, stratagems: [] }); g.notify = async () => {}; g.players[0].detachment = 'Biosanctic Broodsurge'; D.install(g); await g.trigger('startOfBattle');
  ok(a.chargeMod === 1 || (g.activeEffects || []).some(e => e.target === a && e.ops.some(o => o.k === 'unit.chargeMod' && o.n === 1)), '+1 a la carga');
  const w = { name: 'x', abilities: [], A: 3 };
  const x = { S: 4, AP: 0, D: 1, skill: 3 }; E.modifyAttack(g, a, en, w, x, true, a.models[0]); ok(!x.sustained, 'sin cargar: nada');
  g.tf(a).charged = true; await g.trigger('unitSelectedToFight', a, 0);
  const y = { S: 4, AP: 0, D: 1, skill: 3 }; E.modifyAttack(g, a, en, w, y, true, a.models[0]); ok(y.sustained === 1, 'cargó: Sustained Hits 1: ' + JSON.stringify(y));
  ok(!(g.activeEffects || []).some(e => e.ops.some(o => o.k === 'wep.A')), 'ya no +1 Ataques');
  console.log('hypermorphic ok');
} catch (e) { console.error(e); process.exit(1); } })();
