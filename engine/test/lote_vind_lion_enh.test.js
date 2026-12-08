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
  { const Gm = require('../geom'); const T0 = require('../terrain'); game.scenario = { areas: [], objectives: [{ id: 'o1', x: 0, y: 0, controller: 0 }], board: { w: 60, h: 44 } }; game.engagedWith = () => [];
    const vd = mk3('The Angelic Host', 'Visage of Death', ['JUMP PACK']), av = mk3('Reclamation Force', 'Avenging Avatar (Aura)'), sd2 = mk3('Anvil Siege Force', 'Stoic Defender');
    const foe = mk(1, ['INFANTRY'], 200, 5); foe.startingStrength = 5; game.units.push(foe); vd.models[0].x = 300; av.models[0].x = 300; av.models[0].y = 300; vd.models[0].y = 300; sd2.models[0].x = 0; sd2.models[0].y = 0;
    D.installEnhancements(game); await Promise.all(game._enhPromises || []);
    game.engagedWith = u => u === vd ? [foe] : []; const ex = () => game.bsExtraFns.flatMap(f => f(1)); assert(ex().includes(foe), 'Visage: unidad enemiga enganchada con el portador hace test'); game.engagedWith = () => []; assert(!ex().includes(foe), 'Visage: no enganchada no');
    foe.models[0].x = 305; foe.models[0].y = 300; foe.models.slice(1).forEach(m => { m.destroyed = true; }); assert(ex().includes(foe), 'Avenging Avatar: bajo fuerza inicial a ≤9" hace test'); foe.models.forEach(m => { m.destroyed = false; m.x = 305; m.y = 300; }); assert(!ex().includes(foe), 'a fuerza inicial: no');
    assert(sd2.flags.bsOCHalf && sd2.flags.fnpDyn(sd2.models[0]) === 6, 'Stoic Defender: FNP 6+ sobre objetivo controlado'); sd2.models[0].x = 150; assert(!sd2.flags.fnpDyn(sd2.models[0]), 'fuera de objetivo: sin FNP'); }
  { const fc = mk3('Anvil Siege Force', 'Fleet Commander', ['CAPTAIN']); const foe2 = mk(1, ['INFANTRY'], 20, 1); foe2.models[0].x = 20; foe2.models[0].y = 20; foe2.models[0].r = 1; game.units.push(foe2); fc.models[0].x = 5; fc.models[0].y = 5; game.scenario.board = { w: 60, h: 44 };
    const calls = []; game.ask = async (t, p, o, d) => { if (t === 'placeFleetMarker') { calls.push(o); return calls.length === 1 ? { x: 14, y: 20 } : { x: 26, y: 20 }; } return d(); }; game.ctx = () => ({}); game.flushDestroyed = async () => {}; const notes = []; game.notify = async m => { notes.push(m); };
    D.installEnhancements(game); await Promise.all(game._enhPromises || []); game.trigger.call(game, 'x');
    await game.trigger('startOfShooting', 0); assert(notes.some(m => /primer marcador en \(14"/.test(m)), 'primer marcador'); await game.trigger('startOfShooting', 0);
    assert(notes.some(m => /pasa sobre/.test(m) && new RegExp(foe2.name).test(m)), 'la línea pasa sobre la unidad enemiga'); assert(notes.some(m => new RegExp(foe2.name + ': tira D6').test(m) || new RegExp(foe2.name + '.*D6 = ').test(m)), 'tirada D6');
    notes.length = 0; await game.trigger('startOfShooting', 0); assert(!notes.some(m => /Fleet Commander/.test(m)), 'solo una vez por batalla'); }
  { game.ask = async (t, p, o, d) => d(); game.phase = 'command';
    const sc = mk3('Reclamation Force', 'Scroll of Proclamation'); D.installEnhancements(game); await Promise.all(game._enhPromises || []); const fx = mk(1, ['INFANTRY'], 300, 1); game.inObjectiveRange = x => x === fx; assert(sc.flags.rrChargeTgtFn(game, sc, [fx]) && !sc.flags.rrChargeTgtFn(game, sc, [sc]), 'Scroll: repetir carga si un objetivo está en rango de objetivo');
    const lib = mk3('Armoured Speartip', 'Liberator'); lib.models[0].x = 0; lib.models[0].y = 0; game.scenario.objectives = [{ id: 'oL', x: 0, y: 0, controller: 0 }]; D.installEnhancements(game); await Promise.all(game._enhPromises || []); await game.trigger('endOfCommand', 0); assert.strictEqual(game.scenario.objectives[0].secured, 0, 'Liberator: objetivo asegurado');
    const ac = mk3('Armoured Speartip', 'Armoured Commander'), tr = mk(0, [...K, 'TRANSPORT'], 90); tr.location = 'reserves'; game.units.push(tr); D.installEnhancements(game); await Promise.all(game._enhPromises || []); await game.trigger('startOfMovement', 0); assert(tr.flags.roundPlus1, 'Armoured Commander: Transporte cuenta una ronda más'); await game.trigger('endOfPhase'); assert(!tr.flags.roundPlus1, 'se acaba al final de la fase');
    const dg = mk3('Orbital Assault Force', 'Dedicated Gunship', ['TERMINATOR']); D.installEnhancements(game); await Promise.all(game._enhPromises || []); game.phase = 'fight'; game.active = 1; await game.trigger('endOfPhase'); assert.strictEqual(dg.location, 'reserves', 'Dedicated Gunship: a Reservas'); }
  assert(!game.units.filter(u => u.enhancement && u.enhancement.pending).length, 'sin mejoras pendientes');
  console.log('lote_vind_lion_enh ok');
})().catch(e => { console.error(e); process.exit(1); });
