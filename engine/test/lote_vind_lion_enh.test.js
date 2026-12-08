(async () => {
  const assert = require('assert'), U = require('../unit'), D = require('../detrules');
  const mk = (o, kw, x, n = 1) => U.mkUnit({ owner: o, name: kw[0] + o, keywords: kw, location: 'battlefield', models: Array.from({ length: n }, (_, i) => U.mkModel({ prof: { W: 5, T: 4, Sv: 3, M: 6 }, wounds: 5, x: x + i, y: 1, r: .5, onBattlefield: true, keywords: kw, weapons: [] })) });
  const game = { units: [], players: [{ detachments: [] }, {}], activeEffects: [], hooks: {}, dice: { expr: () => 1, d6: () => 4 }, on(k, f) { (this.hooks[k] ||= []).push(f); }, async trigger(k, ...x) { for (const f of this.hooks[k] || []) await f(this, ...x); }, async notify() {}, async ask(t, p, o, d) { return d(); }, round: 1, turn: 1, engagedWith: () => [] };
  const K = ['ADEPTUS ASTARTES', 'CHARACTER', 'INFANTRY'];
  const a = mk(0, [...K, 'ANCIENT'], 0); a.enhancement = { detachment: 'Vindication Task Force', name: 'Imperialis of the Eternal Crusade' };
  const b = mk(0, K, 5, 3); b.enhancement = { detachment: 'Vindication Task Force', name: 'Consecrating Aura' };
  const c = mk(0, K, 10); c.enhancement = { detachment: 'Lion’s Blade Task Force', name: 'Calibanite Armaments' };
  const d = mk(0, [...K, 'RAVENWING'], 15); d.enhancement = { detachment: 'Lion’s Blade Task Force', name: 'Lord of the Hunt' };
  const e = mk(0, [...K, 'CAPTAIN'], 20); e.enhancement = { detachment: 'Lion’s Blade Task Force', name: 'Stalwart Champion' };
  game.units.push(a, b, c, d, e); const oc0 = e.models[0].prof.OC || 0; D.installEnhancements(game); await Promise.all(game._enhPromises || []);
  const ops = u => game.activeEffects.filter(x => x.target === u).flatMap(x => x.ops);
  assert.strictEqual(a.flags.chargeAura, 2, 'Imperialis: -2 carga'); assert(ops(b).some(o => o.k === 'unit.inv' && o.x === 5), 'Consecrating Aura');
  assert(ops(c).some(o => o.k === 'atk.mod' && o.stat === 'd' && o.n === 1 && o.onlyModel === c.models[0]), 'Calibanite: +1 D solo portador');
  assert(ops(d).some(o => o.k === 'unit.elig' && o.do === 'declare a charge' && o.after === 'fellback') && d.flags.rrDesperate, 'Lord of the Hunt');
  assert((e.models[0].prof.OC || 0) === oc0 + 1 || ops(e).some(o => o.k === 'unit.stat' && o.stat === 'OC'), 'Stalwart Champion: +1 OC');
  assert(!game.units.filter(u => u.enhancement && u.enhancement.pending).length, 'sin mejoras pendientes');
  console.log('lote_vind_lion_enh ok');
})().catch(e => { console.error(e); process.exit(1); });
