(async () => {
  const assert = require('assert'), U = require('../unit'), D = require('../detrules'), E = require('../effects');
  const mk = (o, kw, x, n = 1) => U.mkUnit({ owner: o, name: kw[0] + o, keywords: kw, location: 'battlefield', models: Array.from({ length: n }, (_, i) => U.mkModel({ prof: { W: 5, T: 4, Sv: 3, M: 6 }, wounds: 5, x: x + i, y: 1, r: .5, onBattlefield: true, keywords: kw, weapons: [] })) });
  const game = { units: [], players: [{ detachments: ['Brute Bosses'] }, {}], activeEffects: [], hooks: {}, dice: { expr: () => 1, d6: () => 4 }, on(k, f) { (this.hooks[k] ||= []).push(f); }, async trigger(k, ...x) { for (const f of this.hooks[k] || []) await f(this, ...x); }, async notify() {}, async ask(t, p, o, d) { return d(); }, round: 1, turn: 1, engagedWith: () => [] };
  const h = mk(0, ['ADEPTUS ASTARTES', 'CHARACTER', 'TERMINATOR', 'INFANTRY'], 0, 3); h.enhancement = { detachment: 'Hammer of Avernii', name: 'Spiritus Ferrum' };
  const e2 = mk(0, ['ADEPTUS ASTARTES', 'CHARACTER', 'TERMINATOR', 'INFANTRY'], 5); e2.enhancement = { detachment: "Emperor's Shield", name: 'Malodraxian Standard' };
  const e3 = mk(0, ['ADEPTUS ASTARTES', 'CHARACTER', 'TERMINATOR', 'INFANTRY'], 9, 2); e3.enhancement = { detachment: "Emperor's Shield", name: 'Disciple of Rhetoricus' };
  game.units.push(h, e2, e3); const oc0 = e3.models[0].prof.OC || 0;
  D.installEnhancements(game); await Promise.all(game._enhPromises || []);
  const ops = u => game.activeEffects.filter(e => e.target === u).flatMap(e => e.ops);
  assert(ops(h).some(o => o.k === 'wep.A' && o.n === 1 && o.onlyModel === h.models[0]), 'Spiritus Ferrum: +1 A solo al portador');
  assert(ops(e2).some(o => o.k === 'def.mod' && o.cond === 'S>T'), 'Malodraxian Standard');
  assert((e3.models[0].prof.OC || 0) === oc0 + 1, 'Disciple of Rhetoricus: OC +1 al portador');
  for (const n of ['Medusan Roar', 'Steel Font', 'Iron Laurel', 'Indomitable Champion', 'Champion of the Feast']) { const u = mk(0, ['ADEPTUS ASTARTES', 'CHARACTER', 'TERMINATOR', 'INFANTRY'], 20, 2); u.enhancement = { detachment: n === 'Indomitable Champion' || n === 'Champion of the Feast' ? "Emperor's Shield" : 'Hammer of Avernii', name: n }; game.units.push(u); }
  D.installEnhancements(game); await Promise.all(game._enhPromises || []);
  assert(!game.units.filter(u => u.enhancement && u.enhancement.pending).length, 'sin mejoras pendientes');
  console.log('lote_hammer_enh ok');
})().catch(e => { console.error(e); process.exit(1); });
