(async () => {
  const assert = require('assert'), U = require('../unit'), D = require('../detrules'), E = require('../effects');
  const mk = (o, kw, x, n = 1) => U.mkUnit({ owner: o, name: kw[0] + o, keywords: kw, location: 'battlefield', models: Array.from({ length: n }, (_, i) => U.mkModel({ prof: { W: 5, T: 4, Sv: 3, M: 6 }, wounds: 5, x: x + i, y: 1, r: .5, onBattlefield: true, keywords: kw, weapons: [] })) });
  const game = { units: [], players: [{ detachments: ['Brute Bosses'] }, {}], activeEffects: [], hooks: {}, dice: { expr: () => 1, d6: () => 4 }, on(k, f) { (this.hooks[k] ||= []).push(f); }, async trigger(k, ...x) { for (const f of this.hooks[k] || []) await f(this, ...x); }, async notify() {}, async ask(t, p, o, d) { return d(); }, round: 1, turn: 1, engagedWith: () => [] };
  const wb = mk(0, ['ORKS', 'CHARACTER', 'WARBOSS', 'INFANTRY'], 0); wb.enhancement = { detachment: 'Brute Bosses', name: 'Da Gobshot Thunderbuss' };
  const wb2 = mk(0, ['ORKS', 'CHARACTER', 'WARBOSS', 'INFANTRY'], 3); wb2.enhancement = { detachment: 'Brute Bosses', name: 'Brutal But Kunnin’' };
  const wb3 = mk(0, ['ORKS', 'CHARACTER', 'WARBOSS', 'INFANTRY'], 6); wb3.enhancement = { detachment: 'Brute Bosses', name: 'Proper Killy' };
  const wp = mk(0, ['ORKS', 'CHARACTER', 'PSYKER', 'INFANTRY'], 9); wp.enhancement = { detachment: 'Wurrband', name: 'Da Krunch' };
  game.units.push(wb, wb2, wb3, wp);
  D.installEnhancements(game); await Promise.all(game._enhPromises);
  const ops = u => game.activeEffects.filter(e => e.target === u).flatMap(e => e.ops);
  assert(wb.models[0].weapons.some(w => w.name === 'Da Gobshot Thunderbuss' && w.A === '6'));
  assert(ops(wb2).some(o => o.stat === 'd' && o.n === 1 && o.onlyModel === wb2.models[0]));
  assert(ops(wb3).some(o => o.k === 'atk.rr' && o.what === 'hit'));
  assert(wp.models[0].weapons.some(w => w.name === 'Da Krunch' && w.abilities.includes('PSYCHIC')));
  // 'Ard as Nails y Powers of da Waaagh! registrados
  assert(D.RULES[D.norm('Brute Bosses')] && D.RULES[D.norm('Wurrband')]);
  // More Dakka!: la mejora homónima NO usa la versión de Brute Bosses
  const md = mk(0, ['ORKS', 'CHARACTER', 'INFANTRY'], 12); md.enhancement = { detachment: 'More Dakka!', name: 'Da Gobshot Thunderbuss' }; game.units.push(md);
  D.installEnhancements(game); await Promise.all(game._enhPromises); assert(!md.models[0].weapons.length);
  // Psychic: Wurrband da dos habilidades a un Weirdboy
  const P = require('../psychic'); assert(P.EFFECTS['roar of mork'] && P.EFFECTS['visions of violence']);
  console.log('new7 ok');
})().catch(e => { console.error(e); process.exit(1); });
