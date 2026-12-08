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
  const f = mk(0, [...K, 'CHAPLAIN'], 25); f.enhancement = { detachment: 'Companions of Vehemence', name: 'Merciless Denunciation' }; const h2 = mk(0, K, 30); h2.enhancement = { detachment: 'Companions of Vehemence', name: 'Oathbound Exemplar' }; const i2 = mk(0, K, 35); i2.enhancement = { detachment: 'Companions of Vehemence', name: 'Zealous Vanguard' }; const j2 = mk(0, [...K, 'CHAPLAIN'], 40); j2.enhancement = { detachment: 'Companions of Vehemence', name: 'Incendiary Animus' };
  game.units.push(f, h2, i2, j2); D.installEnhancements(game); await Promise.all(game._enhPromises || []);
  assert(ops(f).some(o => o.k === 'atk.rr' && o.what === 'hit' && o.v === 'all') && ops(h2).some(o => o.flag === 'advRollBonus') && ops(i2).some(o => o.abil === 'SCOUTS 6"') && ops(j2).some(o => o.stat === 'ap' && o.n === 1), 'enhancements de Companions of Vehemence');
  const k2 = mk(0, K, 45); k2.enhancement = { detachment: 'Anvil Siege Force', name: 'Architect of War' }; const l2 = mk(0, [...K, 'VEHICLE'], 50); l2.enhancement = { detachment: 'Headhunter Task Force', name: 'Firestorm Coordinators' }; game.units.push(k2, l2); D.installEnhancements(game); await Promise.all(game._enhPromises || []);
  assert(ops(k2).some(o => o.abil === 'IGNORES COVER') && ops(l2).some(o => o.abil === 'SUSTAINED HITS 1' && o.onlyModel === l2.models[0]), 'Architect of War / Firestorm Coordinators');
  const m2 = mk(0, K, 55); m2.enhancement = { detachment: 'Vanguard Spearhead', name: 'The Blade Driven Deep' }; const n2 = mk(0, [...K, 'JUMP PACK'], 60); n2.enhancement = { detachment: 'The Angelic Host', name: 'Archangel’s Shard' }; game.units.push(m2, n2); D.installEnhancements(game); await Promise.all(game._enhPromises || []);
  assert(ops(m2).some(o => o.abil === 'INFILTRATORS') && ops(n2).filter(o => o.onlyModel === n2.models[0]).map(o => o.abil).sort().join() === 'ANTI-CHAOS 5+,LANCE', 'Blade Driven Deep / Archangel’s Shard');
  game.tf = u => (u._tf ||= {}); game.inObjectiveRange = () => true; game.phase = 'shooting';
  const mk3 = (det, name, extra = []) => { const x = mk(0, [...K, ...extra], 70 + game.units.length * 3); x.enhancement = { detachment: det, name }; game.units.push(x); return x; };
  const s1 = mk3('Reclamation Force', 'Seals of Reconquest'), s2 = mk3('Reclamation Force', 'Liberatum'), s3 = mk3('Orbital Assault Force', 'Laurels of Thunder'), s4 = mk3('Orbital Assault Force', 'Veteran of the Vanguard'), s5 = mk3('Armoured Speartip', 'Shock Deployment', ['TERMINATOR']);
  D.installEnhancements(game); await Promise.all(game._enhPromises || []);
  assert(ops(s1).some(o => o.k === 'unit.inv' && o.x === 5) && ops(s4).some(o => o.abil === 'SCOUTS 6"'), 'Seals / Veteran of the Vanguard');
  const lb = ops(s2).filter(o => o.k === 'atk.rr'); assert(lb.length === 2 && lb.every(o => o.onlyModel === s2.models[0] && o.cond.fn(game, s2, null, s1)), 'Liberatum: repetir impactar y herir en objetivo');
  assert((game.rrChargeFns || []).some(f => f(s3) === false) && !(game.rrChargeFns || []).some(f => f(s3)), 'Laurels: sin setUp no repite'); game.tf(s3).setUp = true; assert((game.rrChargeFns || []).some(f => f(s3)), 'Laurels: con setUp repite carga');
  const sd = ops(s5).find(o => o.abil === 'SUSTAINED HITS 1'); assert(!sd.cond.fn(game, s5), 'Shock Deployment: sin desembarcar no'); game.tf(s5).disembarked = 'normal'; assert(sd.cond.fn(game, s5), 'tras desembarcar sí');
  const bf = mk3('Anvil Siege Force', 'Indomitable Fury', ['GRAVIS']), bs = mk3('The Lost Brethren', 'Blood Shard', ['DEATH COMPANY']); const E0 = require('../effects'); const rs = E0.returnSlot; E0.returnSlot = () => null;
  game.units.forEach(x => { x.models.forEach(m => { m.prof.W = m.prof.W || 5; }); }); D.installEnhancements(game); await Promise.all(game._enhPromises || []);
  { const m = bs.models[0]; m.wounds = 0; m.destroyed = true; await game.trigger('modelDestroyed', m); await game.trigger('endOfPhase'); assert(!m.destroyed && m.wounds === 3, 'Blood Shard: vuelve con 3 heridas'); }
  { const m = bf.models[0]; m.wounds = 0; m.destroyed = true; await game.trigger('modelDestroyed', m); await game.trigger('endOfPhase'); assert(!m.destroyed && m.wounds === m.prof.W, 'Indomitable Fury: vuelve con todas las heridas'); }
  E0.returnSlot = rs;
  assert(!game.units.filter(u => u.enhancement && u.enhancement.pending).length, 'sin mejoras pendientes');
  console.log('lote_vind_lion_enh ok');
})().catch(e => { console.error(e); process.exit(1); });
