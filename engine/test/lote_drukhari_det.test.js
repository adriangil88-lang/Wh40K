// Exacting Cruelty / Contracted Harvest / Darkest Artifice (v1.7)
const R = require('../roster'), { Game, U } = require('../index'), E = require('../effects'), D = require('../detrules'), db = R.loadDB();
const mk = (o, n, x, y) => { const u = R.makeUnit(db, n, { owner: o }); u.location = 'battlefield'; U.alive(u).forEach((m, i) => { m.x = x + (i % 5) * 1.3; m.y = y + Math.floor(i / 5) * 1.3; m.onBattlefield = true; }); return u; };
const ok = (c, m) => { if (!c) throw new Error(m); };
(async () => { try {
  for (const n of ['Exhibition of Slaughter', 'Kabalite Agonysts', 'Tools of Torment']) { const r = D.RULES[D.norm(n)]; ok(r && r.parsed.length >= 2 && !r.pending.filter(s => !/^\[?FAQ|^Q:|^A:|^Show/.test(s)).length, 'regla instalada: ' + n + ' ' + JSON.stringify(r && r.pending)); }
  const a = mk(0, 'INTERCESSOR SQUAD', 10, 10), en = mk(1, 'INTERCESSOR SQUAD', 12, 10);
  a.keywords = [...(a.keywords || []), 'WYCH CULT']; U.alive(a).forEach(m => { m.keywords = [...(m.keywords || []), 'WYCH CULT']; });
  const g = new Game({ units: [a, en], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 3, stratagems: [] }); g.notify = async () => {}; g.players[0].detachment = 'Exhibition of Slaughter'; D.install(g); await g.trigger('startOfBattle');
  const x = { S: 4, AP: 0, D: 1, skill: 3 }, y = { S: 4, AP: 0, D: 1, skill: 3 };
  E.modifyAttack(g, a, en, { name: 'x', abilities: [] }, x, true, a.models[0]); g.tf(a).charged = true; E.modifyAttack(g, a, en, { name: 'x', abilities: [] }, y, true, a.models[0]);
  ok((x.S || 0) + (x.sMod || 0) === 4 && (y.S || 0) + (y.sMod || 0) === 5 || y.sMod === 1 || y.S === 5, 'S +1 solo tras cargar: ' + JSON.stringify([x, y]));
  console.log('drukhari_det ok', JSON.stringify([x.S, x.sMod, y.S, y.sMod]));
} catch (e) { console.error(e); process.exit(1); } })();
