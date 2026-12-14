// Helhunt Lance · Aspect of the Beast (v1.7): aura 9": unidades WAR DOG amigas repiten tiradas de herir de 1
const R = require('../roster'), { Game, U } = require('../index'), E = require('../effects'), D = require('../detrules'), db = R.loadDB();
const mk = (o, n, x, y) => { const u = R.makeUnit(db, n, { owner: o }); u.location = 'battlefield'; U.alive(u).forEach((m, i) => { m.x = x + (i % 5) * 1.3; m.y = y + Math.floor(i / 5) * 1.3; m.onBattlefield = true; }); return u; };
const ok = (c, m) => { if (!c) throw new Error(m); };
(async () => { try {
  const k = mk(0, 'KNIGHT PALADIN', 10, 10); k.enhancement = { detachment: 'Helhunt Lance', name: 'Aspect of the Beast' };
  const wd = mk(0, 'INTERCESSOR SQUAD', 14, 10); wd.keywords = [...(wd.keywords || []), 'WAR DOG']; U.alive(wd).forEach(m => { m.keywords = [...(m.keywords || []), 'WAR DOG']; });
  const far = mk(0, 'INTERCESSOR SQUAD', 40, 10); far.keywords = [...(far.keywords || []), 'WAR DOG']; U.alive(far).forEach(m => { m.keywords = [...(m.keywords || []), 'WAR DOG']; });
  const en = mk(1, 'INTERCESSOR SQUAD', 25, 10);
  const g = new Game({ units: [k, wd, far, en], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 3, stratagems: [] }); g.notify = async () => {}; g.players[0].detachment = 'Helhunt Lance';
  D.install(g); await g.trigger('startOfBattle');
  const a = { S: 4, AP: 0, D: 1, skill: 3 }, b = { S: 4, AP: 0, D: 1, skill: 3 };
  E.modifyAttack(g, wd, en, { name: 'x', abilities: [] }, a, true, wd.models[0]); E.modifyAttack(g, far, en, { name: 'x', abilities: [] }, b, true, far.models[0]);
  ok(/rr/i.test(JSON.stringify(a)) && /wound/i.test(JSON.stringify(a)), 'WAR DOG a ≤9" repite 1s para herir: ' + JSON.stringify(a));
  ok(!/wound/i.test(JSON.stringify(b).replace(/to wound/g, '')) || JSON.stringify(b) !== JSON.stringify(a), 'WAR DOG lejano no: ' + JSON.stringify(b));
  ok(JSON.stringify(a) !== JSON.stringify(b), 'diferencia entre cercana y lejana'); console.log('aspect_beast ok', JSON.stringify(a), JSON.stringify(b));
} catch (e) { console.error(e); process.exit(1); } })();
