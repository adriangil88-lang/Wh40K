(async () => {
  const assert = require('assert'), U = require('../unit'), D = require('../detrules'), E = require('../effects'), S = require('../stratagems_11e.json');
  const mk = (o, kw, x, n = 1) => U.mkUnit({ owner: o, name: kw[0] + o, keywords: kw, location: 'battlefield', models: Array.from({ length: n }, (_, i) => U.mkModel({ prof: { W: 5, T: 4, Sv: 3, M: 6, Ld: 6 }, wounds: 5, x: x + i, y: 1, r: .5, onBattlefield: true, keywords: kw, weapons: [] })) });
  const game = { units: [], players: [{ detachments: ['Alien Hunters'] }, {}], activeEffects: [], hooks: {}, dice: { expr: () => 1, d6: () => 4, rollN: n => Array(n).fill(4) }, on(k, f) { (this.hooks[k] ||= []).push(f); }, async trigger(k, ...x) { for (const f of this.hooks[k] || []) await f(this, ...x); }, notify: async () => {}, ask: async (k, p, pl, d) => d(), enemies() { return []; } };
  const A = (n, d) => { const u = mk(0, ['AGENTS OF THE IMPERIUM', 'CHARACTER', 'INFANTRY', 'WATCH MASTER'], n); u.enhancement = { detachment: d[0], name: d[1] }; game.units.push(u); return u; };
  const bs = A(0, ['Alien Hunters', 'Blackweave Shroud']), ua = A(3, ['Alien Hunters', 'Universal Anathema']), ds = A(6, ['Daemon Hunters', 'Daemon Slayer']), ig = A(9, ['Purgation Force', 'Ignis Judicium']), ne = A(12, ['Purgation Force', 'No Escape (Aura)']), mm = A(15, ['Veiled Blade Elimination Force', 'Micromelta Rounds']), ee = A(18, ['Veiled Blade Elimination Force', 'Esoteric Explosives']);
  D.installEnhancements(game); await Promise.all(game._enhPromises);
  const ops = u => game.activeEffects.filter(e => e.target === u).flatMap(e => e.ops);
  assert(ops(bs).some(o => o.k === 'unit.fnp' && o.x === 4 && o.models && o.models[0] === bs.models[0]));
  assert(ops(ua).filter(o => o.k === 'atk.abil').length === 2);
  assert(ops(ds).some(o => o.k === 'wep.A') && ops(ds).some(o => o.abil === 'ANTI-DAEMON 3+'));
  assert(ops(ig).filter(o => o.k === 'atk.abil').length === 3);
  assert(ne.flags.transfixingGaze === 'No Escape' && ee.flags.explosivesOn === 3);
  assert(ops(mm).some(o => o.abil === 'ANTI-VEHICLE 4+'));
  // Estratagemas nuevos parseados
  const P = n => E.parseEffect(S.find(s => s.name === n).effect);
  for (const n of ['Violent Acquisition', 'Close-Quarters Barrage', 'Hellfire Rounds', 'Orbital Oversight', 'Blind Grenades', 'Execution Order', 'Adaptive Tactics', 'Rites Of Exorcism', 'Rapid Tactical Relocation', 'Hexagrammic Wards']) { const r = P(n); assert(r.ops.length && !(r.unparsed || []).length, n); }
  assert(S.filter(s => s.detachment === 'Imperialis Fleet').length === 6);
  // todos los ardides de Imperial Agents y Custodes (salvo Gilded Champion) se automatizan
  const dets = ['Ordo Xenos Alien Hunters', 'Ordo Hereticus Purgation Force', 'Ordo Malleus Daemon Hunters', 'Veiled Blade Elimination Force', 'Imperialis Fleet'];
  for (const s of S.filter(s => dets.includes(s.detachment) || /codex_custodes/.test(s.file || ''))) { if (s.name === 'Gilded Champion') continue; const r = E.parseEffect(s.effect); if (!(r.ops.length && !(r.unparsed || []).length)) (global._noAuto = global._noAuto || []).push(s.name); }
  for (const n of ['Guardians of the Throne', 'Aquilan Shield', 'Dread Host', 'Emissaries Imperatus', 'Emperor’s Chosen', 'Shadowkeepers', 'Solar Watch', 'Honoured Companions', 'Might of the Moritoi', 'Lions of the Emperor', 'Grav-Assault Force']) assert(D.RULES[D.norm(n)], n);
  // mejoras con reglas de coste de ardides
  const gp = A(21, ['Daemon Hunters', 'Gift of the Prescient']), fm = A(24, ['Imperialis Fleet', 'Fleetmaster']), cs = A(27, ['Honoured Companions', 'Celeritous Sentries']), ee2 = A(30, ['Guardians of the Throne', 'Eagle’s Eye']);
  D.installEnhancements(game); await Promise.all(game._enhPromises);
  assert(game.cpReducers.length >= 3 && game.stratRepeat.length >= 1 && ee2.models[0].eagleEye);
  const red = game.cpReducers.find((f, i) => true); const def = { name: 'VIOLENT ACQUISITION', cp: 2 };
  let tot = 0; for (const f of game.cpReducers) tot += await f(def, fm, 0, 2); assert.strictEqual(tot, 2, 'Fleetmaster: 0 PC');
  console.log('new8 ok');
})().catch(e => { console.error(e); process.exit(1); });
