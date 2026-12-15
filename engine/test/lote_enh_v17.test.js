// Mejoras v1.7 (registro 9-dic-2026): Drill Commander, Malevolent Heraldry, Enraged Reserves, Graviton Vault, Soul Link, Enhanced Senses, Writ/Labyrinthine (datos+parse)
const R = require('../roster'), { Game, U } = require('../index'), D = require('../detrules'), db = R.loadDB(), raw = require('../detachments_raw.json');
const ok = (c, m) => { if (!c) throw new Error(m); };
const mk = (o, n, x, y, enh) => { const u = R.makeUnit(db, n, { owner: o, count: /THUNDERKYN/.test(n) ? 3 : undefined }); u.location = 'battlefield'; U.alive(u).forEach((m, i) => { m.x = x + (i % 5) * 1.3; m.y = y + Math.floor(i / 5) * 1.3; m.onBattlefield = true; }); if (enh) u.enhancement = enh; return u; };
const game = (units, det) => { const g = new Game({ units, scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 3, stratagems: [] }); g.notify = async () => {}; g.ask = async (k, p, pl, d) => d(); g.players[0].detachment = det; D.install(g); return g; };
(async () => { try {
  // datos
  const enh = (d, n) => raw.find(x => x.name === d).enhancements.find(e => e.name === n);
  ok(/-1 Ld/.test(enh('Traitoris Lance', 'Malevolent Heraldry').text) && /2\+/.test(enh('Crusher Stampede', 'Enraged Reserves').text) && enh('Crusher Stampede', 'Enhanced Senses') && !enh('Crusher Stampede', 'Null Nodules') && enh('Exhibition of Slaughter', 'Prelude Performer'), 'datos');
  const pe = D.parseEnhancement(enh('Crusher Stampede', 'Enhanced Senses').text); ok(!pe.unparsed.length && pe.ops[0].stat === 'bs', 'Enhanced Senses parsea');
  ok(!D.parseEnhancement(enh('Exhibition of Slaughter', 'Prelude Performer').text).unparsed.length, 'Prelude Performer');
  // Malevolent Heraldry (aura -1 Ld ⇒ −1 a battle-shock a ≤9") + Enraged Reserves + Drill Commander (flags)
  const k = mk(0, 'KNIGHT PALADIN', 10, 10, { detachment: 'Traitoris Lance', name: 'Malevolent Heraldry' }), near = mk(1, 'INTERCESSOR SQUAD', 16, 10), far = mk(1, 'INTERCESSOR SQUAD', 40, 10);
  let g = game([k, near, far], 'Traitoris Lance'); await g.trigger('startOfBattle');
  const bs = x => (g.bsModFns || []).reduce((a, f) => a + (f(x, 0) || 0), 0); ok(bs(near) === -1 && bs(far) === 0, 'Malevolent Heraldry: ' + bs(near) + '/' + bs(far));
  const ts = mk(0, 'HIVE TYRANT', 10, 10, { detachment: 'Crusher Stampede', name: 'Enraged Reserves' });
  g = game([ts, near], 'Crusher Stampede'); await g.trigger('startOfBattle'); ok(ts.flags.lingerOnDeath === 2 && ts.flags.lingerMeleeOnly && ts.flags.lingerModelFn(ts.models[0]), 'Enraged Reserves 2+');
  // Graviton Vault
  const gv = mk(0, 'BRÔKHYR THUNDERKYN', 10, 10, { detachment: 'Hearthfyre Arsenal', name: 'Graviton Vault' }); const gf = mk(1, 'INTERCESSOR SQUAD', 20, 10);
  g = game([gv, gf], 'Hearthfyre Arsenal'); await g.trigger('startOfBattle'); gv.flags.hitUnits = new Set([gf]); await g.trigger('afterShooting', gv); ok(gf.flags.suppressed && gf.flags.suppressed.by === 0, 'Graviton Vault suppressed');
  // Soul Link
  const sl = mk(0, 'CHAOS TERMINATOR SQUAD', 10, 10, { detachment: 'Deceptors', name: 'Soul Link' }), lord = mk(0, 'CHAOS LORD', 14, 10), foe = mk(1, 'INTERCESSOR SQUAD', 40, 30);
  g = game([sl, lord, foe], 'Deceptors'); await g.trigger('startOfBattle'); g.round = 1; await g.trigger('startOfRound', 1);
  const bm = sl.models[0]; bm.wounds = 0; bm.destroyed = true; bm.pendingRemoval = true; g.destroyedNow = [{ m: bm }]; await g.flushDestroyed(); ok(!bm.onBattlefield, 'muerto');
  await g.trigger('endOfPhase'); ok(bm.onBattlefield && !bm.destroyed && bm.wounds === Math.min(3, bm.prof.W), 'Soul Link: vuelve con 3 heridas (' + bm.wounds + ')');
  // Power from Pain (v1.7): 2 Pain tokens al inicio de la batalla
  { const ar = mk(0, 'ARCHON', 10, 10), fo = mk(1, 'INTERCESSOR SQUAD', 40, 30); const gp = game([ar, fo], 'Realspace Raiders'); require('../armyrules').install(gp); await gp.trigger('startOfBattle'); ok(gp.players[0].res.PAIN === 2, 'Pain tokens al inicio: ' + gp.players[0].res.PAIN); }
  console.log('lote_enh_v17 OK');
} catch (e) { console.error(e); process.exit(1); } })();
