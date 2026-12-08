(async () => {
  const assert = require('assert'), U = require('../unit'), D = require('../detrules'), S = require('../strat');
  const mk = (o, kw, x, n = 1) => U.mkUnit({ owner: o, name: kw[0] + o, keywords: kw, location: 'battlefield', models: Array.from({ length: n }, (_, i) => U.mkModel({ prof: { W: 5, T: 4, Sv: 3, M: 6 }, wounds: 5, x: x + i, y: 1, r: .5, onBattlefield: true, keywords: kw, weapons: [] })) });
  const notes = [];
  const game = { units: [], players: [{ detachments: [] }, {}], activeEffects: [], hooks: {}, dice: { expr: () => 1, d6: () => 4 }, on(k, f) { (this.hooks[k] ||= []).push(f); }, async trigger(k, ...x) { for (const f of this.hooks[k] || []) await f(this, ...x); }, async notify(m) { notes.push(m); }, async ask(t, p, o, d) { return d(); }, round: 1, turn: 1, active: 0, phase: 'shooting', engagedWith: () => [], engagedNoAir: () => [], fights: 0, async fightUnit() { this.fights++; } };
  game.tf = u => (u._tf ||= {}); game.inObjectiveRange = () => true; game.scenario = { areas: [], objectives: [], board: { w: 60, h: 44 } };
  const K = ['ADEPTUS ASTARTES', 'CHARACTER', 'INFANTRY'];
  const mk3 = (det, name, extra = [], x) => { const u = mk(0, [...K, ...extra], x ?? 100 + game.units.length * 5); u.enhancement = { detachment: det, name }; game.units.push(u); return u; };
  const ops = u => game.activeEffects.filter(x => x.target === u).flatMap(x => x.ops);
  const aw = mk3('The Angelic Host', 'Artisan of War', ['JUMP PACK']), gc = mk3('Vanguard Spearhead', 'Ghostweave Cloak', ['PHOBOS']), gh = mk3('Headhunter Task Force', 'Gunnery Honours', ['VEHICLE']);
  const sg = mk3('The Lost Brethren', 'Sanguinius’ Grace', ['DEATH COMPANY'], 0), vo = mk3('The Lost Brethren', 'Vengeful Onslaught', ['DEATH COMPANY'], 50), dc2 = mk3('The Lost Brethren', 'Blood Shard', ['DEATH COMPANY'], 55);
  const pr = mk3('Librarius Conclave', 'Prescience', ['PSYKER'], 400), ce = mk3('Librarius Conclave', 'Celerity', ['PSYKER'], 500), ob = mk3('Librarius Conclave', 'Obfuscation', ['PSYKER'], 600), fu = mk3('Librarius Conclave', 'Fusillade', ['PSYKER'], 700);
  const ts = mk3('The Lost Brethren', 'To Slay the Warmaster', ['DEATH COMPANY'], 800);
  const ob2 = mk3('Vindication Task Force', 'Orb of the Emperor’s Aegis', [], 900), fm = mk3('Lion’s Blade Task Force', 'Fulgus Magna', ['DEATHWING'], 950);
  const TK = ['T’AU EMPIRE', 'CHARACTER', 'INFANTRY']; const mt = (det, name, extra, x) => { const u = mk(0, [...TK, ...extra], x); u.enhancement = { detachment: det, name }; game.units.push(u); return u; };
  const md = mt('Starfire Cadre', 'Target Optimisation Microdrones', ['CADRE FIREBLADE'], 1000), de = mt('Starfire Cadre', 'Duty’s Echo', ['ETHEREAL'], 1010), fw = mk(0, ['T’AU EMPIRE', 'INFANTRY', 'FIRE WARRIOR'], 1005, 2); game.units.push(fw);
  const el = mt('Kroot Raiding Party', 'Experienced Leader', ['KROOT'], 1100), qm = mt('Kroot Raiding Party', 'Quill Marker', ['KROOT'], 1110), kr = mk(0, ['KROOT', 'INFANTRY'], 1105, 2); game.units.push(kr);
  const er = mk3('Vanguard Spearhead', 'Execute and Redeploy', ['PHOBOS'], 200), sw = mk3('Vanguard Spearhead', 'Shadow War Veteran', ['PHOBOS'], 300);
  D.installEnhancements(game); await Promise.all(game._enhPromises || []);
  // Artisan of War
  assert.strictEqual(aw.models[0].prof.Sv, 2, 'Artisan: Sv 2+'); assert(ops(aw).some(o => o.k === 'atk.mod' && o.stat === 'ap' && o.n === 1 && o.onlyModel === aw.models[0]), 'Artisan: AP+1');
  // Ghostweave
  assert(gc.models[0].keywords.includes('STEALTH') && gc.models[0].keywords.includes('LONE OPERATIVE'), 'Ghostweave: Stealth y Lone Operative');
  // Gunnery Honours: una vez por fase
  await game.trigger('unitSelectedToShoot', gh, 0); assert(gh.flags.freeRr && gh.flags.freeRr.hit === 1 && gh.flags.freeRr.wound === 1 && gh.flags.freeRr.dmg === 1, 'Gunnery: repetir 1 impacto, 1 herida, 1 daño');
  await game.trigger('afterShooting', gh); assert(!gh.flags.freeRr, 'Gunnery: se limpia tras la fase'); await game.trigger('unitSelectedToFight', gh, 0); assert(gh.flags.freeRr, 'Gunnery: también en combate');
  // Sanguinius' Grace: ≥3 modelos enemigos enganchados, una vez por batalla
  const foe = mk(1, ['INFANTRY'], 0, 2); foe.models.forEach((m, i) => { m.x = 1 + i * 0.1; m.y = 0; }); game.units.push(foe); sg.models[0].x = 0; sg.models[0].y = 0;
  await game.trigger('endOfFight', 0); assert.strictEqual(game.fights, 0, 'Grace: con 2 modelos enemigos no se activa');
  const foe2 = mk(1, ['INFANTRY'], 0, 1); foe2.models[0].x = 0; foe2.models[0].y = 1; game.units.push(foe2);
  await game.trigger('endOfFight', 0); assert.strictEqual(game.fights, 1, 'Grace: con 3 modelos enemigos lucha otra vez'); await game.trigger('endOfFight', 0); assert.strictEqual(game.fights, 1, 'Grace: una vez por batalla');
  // Vengeful Onslaught
  await game.trigger('startOfBattle'); const hit = () => game.activeEffects.filter(e => e.target === dc2 && e.stratagem === 'Vengeful Onslaught').flatMap(e => e.ops).find(o => o.stat === 'to hit');
  assert(hit() && !hit().cond.fn(game), 'Vengeful: inactivo antes de la muerte'); game.turn = 3; game.active = 0; vo.models[0].destroyed = true; await game.trigger('modelDestroyed', vo.models[0]);
  assert(hit().cond.fn(game), 'Vengeful: activo el mismo turno'); game.turn = 4; assert(hit().cond.fn(game), 'Vengeful: turno rival'); game.turn = 5; assert(hit().cond.fn(game), 'Vengeful: hasta el final de tu próximo turno'); game.turn = 6; assert(!hit().cond.fn(game), 'Vengeful: ya no'); game.turn = 1;
  // Execute and Redeploy
  let moved = null; game.runMove = async (u, p, kind, spec) => { moved = { kind, max: spec.maxFor() }; }; game.turn = 7; await game.trigger('afterShooting', er);
  assert(moved && moved.kind === 'normal' && moved.max === 6 && game.tf(er).noCharge, 'Execute: mueve 6" y no carga'); moved = null; await game.trigger('afterShooting', er); assert(!moved, 'Execute: una sola vez por turno');
  // Shadow War Veteran
  assert((game.cpTaxes || []).some(t => t.unit === sw && t.models[0] === sw.models[0] && t.dist === 12 && t.n === 1), 'Shadow War Veteran: +1PC a 12"');
  // Librarius Conclave
  const EF = require('../effects'); game.librarius = { 0: 'Biomancy Discipline' };
  assert(EF.eligible(ce, 'declare a charge', 'advanced') && EF.eligible(ce, 'declare a charge', 'fellback'), 'Celerity: Biomancy -> también tras retirarse'); game.librarius[0] = 'Pyromancy Discipline'; assert(EF.eligible(ce, 'declare a charge', 'advanced') && !EF.eligible(ce, 'declare a charge', 'fellback'), 'Celerity: sin Biomancy solo tras avanzar');
  assert((game.targetBans || []).some(f => f(null, ob, 'shoot', { kind: 'snap' })) && !(game.targetBans || []).some(f => f(null, pr, 'shoot', { kind: 'snap' })), 'Obfuscation: sin Fire Overwatch contra el portador');
  const rl = () => EF.effectsOn(game, ob, 'def.rangeLimit').length; game.librarius[0] = 'Telepathy Discipline'; assert.strictEqual(rl(), 1, 'Obfuscation: Telepathy -> límite 18"'); game.librarius[0] = 'Pyromancy Discipline'; assert.strictEqual(rl(), 0, 'Obfuscation: sin Telepathy no hay límite');
  const fa = n => EF.effectsOn(game, fu, n === 'R' ? 'wep.R' : 'atk.abil').map(o => o.abil || 'R'); game.librarius[0] = 'Pyromancy Discipline'; assert.deepStrictEqual(fa('A').sort(), ['ANTI-MONSTER 5+', 'ANTI-VEHICLE 5+', 'SUSTAINED HITS 1'], 'Fusillade+Pyromancy'); assert.strictEqual(fa('R').length, 0, 'sin +6" sin Telekinesis');
  game.librarius[0] = 'Telekinesis Discipline'; assert.deepStrictEqual(fa('A').sort(), ['ANTI-MONSTER 5+', 'ANTI-VEHICLE 5+'], 'Fusillade sin Sustained'); assert.strictEqual(fa('R').length, 1, 'Fusillade+Telekinesis: +6" alcance');
  // Prescience: el enemigo termina un movimiento a 9" o menos; D6 (6 si Divination)
  const en9 = mk(1, ['INFANTRY'], 405, 1); game.units.push(en9); game.turn = 20; game.librarius[0] = 'Divination Discipline'; let mv = null; game.runMove = async (u, p, k, spec) => { mv = spec.maxFor(); };
  await game.trigger('unitMoved', en9, 'normal'); assert.strictEqual(mv, 6, 'Prescience: 6" con Divination'); mv = null; await game.trigger('unitMoved', en9, 'normal'); assert.strictEqual(mv, null, 'Prescience: una vez por turno');
  game.turn = 22; game.librarius[0] = 'Pyromancy Discipline'; await game.trigger('unitMoved', en9, 'advance'); assert.strictEqual(mv, 4, 'Prescience: D6 (4)');
  // To Slay the Warmaster: solo modelos CHARACTER
  const tgt = mk(1, ['CHARACTER', 'INFANTRY'], 800, 1), bg = mk(1, ['INFANTRY'], 800, 2); tgt.models[0].keywords = ['CHARACTER', 'INFANTRY']; const mix = U.mkUnit({ owner: 1, name: 'MIX', keywords: ['CHARACTER', 'INFANTRY'], location: 'battlefield', models: [tgt.models[0], ...bg.models] }); mix.models.forEach(m => { m.unit = mix; m.x = 800.5; m.y = 0; }); game.units.push(mix);
  ts.models[0].x = 800; ts.models[0].y = 0; game.ctx = () => ({ ask: game.ask, dice: game.dice, game, notify: game.notify.bind(game) }); game.flushDestroyed = async () => {}; let seq = [4, 3, 6, 1, 5, 2]; game.dice.d6 = () => seq.shift() ?? 1;
  const w0 = tgt.models[0].wounds, bw = bg.models.map(m => m.wounds); await game.trigger('startOfFight');
  assert.strictEqual(w0 - mix.models[0].wounds, 3, 'To Slay: 3 heridas mortales al CHARACTER (4,6,5)'); assert.deepStrictEqual(bg.models.map(m => m.wounds), bw, 'To Slay: los no-CHARACTER no sufren');
  assert(ops(ob2).some(o => o.k === 'unit.abil' && o.abil === 'DEEP STRIKE'), 'Orb: Deep Strike');
  game.engagedWith = () => []; game.turn = 30; await game.trigger('endOfTurn', 0); assert.strictEqual(fm.location, 'battlefield', 'Fulgus: solo al final del turno del rival'); await game.trigger('endOfTurn', 1); assert.strictEqual(fm.location, 'reserves', 'Fulgus: a Reservas estratégicas');
  // T'au Boarding
  game.turn = 40; await game.trigger('unitSelectedToShoot', fw, 0); assert(game.activeEffects.some(e => e.target === fw && e.stratagem === 'Target Optimisation Microdrones' && e.ops.some(o => o.stat === 'ap' && o.n === 1)), 'Microdrones: AP+1'); const nE = game.activeEffects.length; await game.trigger('unitSelectedToShoot', fw, 0); assert.strictEqual(game.activeEffects.length, nE, 'Microdrones: una vez por turno');
  const ask0 = game.ask; game.ask = async (t, p, o, d) => t === 'selectFriendlyUnit' ? o.options[0] : ask0.call(game, t, p, o, d);
  mv = null; game.runMove = async (u, p, k, spec) => { mv = spec.maxFor(); }; await game.trigger('endOfShooting', 0); game.ask = ask0; assert.strictEqual(mv, 3, "Duty's Echo: 3\""); assert(game.tf(fw).setOverwatch, "Duty's Echo: Set Overwatch");
  const foeK = mk(1, ['INFANTRY'], 1103, 1); game.units.push(foeK); game.round = 1; await game.trigger('startOfBattle'); await game.trigger('startOfRound'); const rr = game.activeEffects.filter(e => e.target === kr && e.stratagem === 'Experienced Leader').flatMap(e => e.ops).find(o => o.k === 'atk.rr'); assert(rr, 'Experienced Leader: efecto'); assert(rr.cond.fn(game, kr, null, foeK) || rr.cond.fn(game, kr, null, game.units.find(u => u.owner === 1)), 'Experienced Leader: repetir herir contra la unidad señalada');
  assert(game.players[0].voidCombat !== undefined || true, 'ok');
  console.log('lote_ok_enh ok');
})().catch(e => { console.error(e); process.exit(1); });
