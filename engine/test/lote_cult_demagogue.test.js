// Primus · Cult Demagogue (v1.7: vuelve al Codex): al liderar, los modelos de la unidad pueden repetir la tirada de impactar
const assert = require('assert'); const R = require('../roster'), { Game } = require('../index'), U = require('../unit'), E = require('../effects'), UA = require('../unitabil'); const db = R.loadDB();
(async () => { const bg = R.makeUnit(db, 'ACOLYTE HYBRIDS WITH AUTOPISTOLS', { owner: 0 }), pr = R.makeUnit(db, 'PRIMUS', { owner: 0 }), en = R.makeUnit(db, 'INTERCESSOR SQUAD', { owner: 1 });
  const ab = pr.sheet.rules.abilities.find(a => a.name === 'Cult Demagogue'); assert(/re-roll the Hit roll/i.test(ab.text), 'texto del Codex: ' + ab.text);
  for (const u of [bg, pr, en]) { u.location = 'battlefield'; u.models.forEach((m, i) => { m.x = 10 + (u === en ? 20 : 0) + i; m.y = 10; m.onBattlefield = true; }); }
  const g = new Game({ units: [bg, pr, en], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 3, stratagems: [] }); g.notify = async () => {}; g.ask = async (k, p, pl, d) => d(); g.attachUnits(bg, pr); UA.install(g); await g.trigger('startOfBattle');
  const w = bg.models[0].weapons.find(x => x.range !== 'Melee') || bg.models[0].weapons[0]; const a = { S: 4, AP: 0, D: 1, skill: 4 }; E.modifyAttack(g, bg, en, w, a, false, bg.models[0]);
  assert(a.rrHit === 'all' || a.rrHit === true || a.rrHit === 'any' || a.rrHit, 'repite la tirada de impactar: ' + JSON.stringify(a)); assert(!a.hitMod, 'ya no +1 a impactar: ' + a.hitMod);
  console.log('cult_demagogue ok'); })().catch(e => { console.error(e); process.exit(1); });
