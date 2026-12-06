(async () => {
  const assert = require('assert'), U = require('../unit'), E = require('../effects'), D = require('../detrules'), R = require('../detachments_raw.json');
  const det = n => R.find(d => d.enhancements.some(e => e.name.replace(/’/g, "'") === n.replace(/’/g, "'")));
  const mk = (o, kw, x) => U.mkUnit({ owner: o, name: kw[0] + o, keywords: kw, location: 'battlefield', models: [U.mkModel({ prof: { W: 5, T: 4, Sv: 3, M: 6 }, wounds: 5, x, y: 1, r: .5, onBattlefield: true, keywords: kw })] });
  const game = { units: [], players: [{}, {}], activeEffects: [], hooks: {}, dice: { expr: () => 1 }, on(k, f) { (this.hooks[k] ||= []).push(f); }, async trigger(k, ...x) { for (const f of this.hooks[k] || []) await f(this, ...x); }, notify: async () => {}, ask: async (k, p, pl, d) => d(), scenario: { objectives: [] } };
  const names = ['Targetin’ Gizmos', 'Kustom Shokk Box', 'Supa-burny Fuel', 'Da Kaptin', 'Bionik Workshop', 'Razgit’s Magik Map', 'Hagiomnifex'];
  const us = {};
  for (const n of names) { const d = det(n); assert(d, n); const u = mk(0, ['ORKS', 'CHARACTER', 'X' + n.length], 0); u.enhancement = { detachment: d.name, name: n }; game.units.push(u); us[n] = u; }
  D.installEnhancements(game); await Promise.all(game._enhPromises);
  const ops = u => game.activeEffects.filter(e => e.target === u).flatMap(e => e.ops);
  assert(ops(us['Targetin’ Gizmos']).some(o => o.abil === 'IGNORES COVER' && o.cond.embKw === 'BIG MEK'));
  assert(ops(us['Supa-burny Fuel']).some(o => o.n === '3D6'));
  assert.strictEqual(us['Bionik Workshop'].models[0].prof.M, 8);   // D3 = 1 → Bionik Legs
  assert(!ops(us['Kustom Shokk Box']).length);
  assert(game.hooks.startOfPhase.length >= 1 && game.hooks.redeploy.length === 1);
  const r = U.battleShockRoll(Object.assign(mk(0, ['X'], 0), { flags: { bsAuto: true } }), { twoD6: () => 2 }); assert(r.success);
  console.log('new6 ok');
})().catch(e => { console.error(e); process.exit(1); });
(() => { const assert = require('assert'), E = require('../effects'), S = require('../stratagems_11e.json');
  assert.deepStrictEqual(E.parseEffect(S.find(s => s.name === 'Call Dat Dakka?').effect).ops, [{ k: 'snapReact' }]);
  const r = E.parseEffect(S.find(s => s.name === 'Mobile Dakkastorm').effect); assert(r.auto && r.ops[0].k === 'dakkastorm');
  console.log('new6b ok'); })();
