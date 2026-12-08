// Bastion Task Force · Interlocking Tactics (texto literal Wahapedia 11e)
const R = require('../roster'), { Game, U } = require('../index'), E = require('../effects'), db = R.loadDB();
const mk = (o, n, x, y) => { const u = R.makeUnit(db, n, { owner: o }); u.location = 'battlefield'; U.alive(u).forEach((m, i) => { m.x = x + (i % 5) * 1.3; m.y = y + Math.floor(i / 5) * 1.3; m.onBattlefield = true; }); return u; };
const ok = (c, m) => { if (!c) throw new Error(m); };
(async () => { try {
  const bl = mk(0, 'INTERCESSOR SQUAD', 10, 10), en = mk(1, 'INTERCESSOR SQUAD', 20, 10), en2 = mk(1, 'INTERCESSOR SQUAD', 30, 10), other = mk(0, 'INTERCESSOR SQUAD', 12, 20);
  ok(U.unitKeywords(bl).has('BATTLELINE') && U.unitKeywords(bl).has('ADEPTUS ASTARTES'), 'Intercessors son ADEPTUS ASTARTES BATTLELINE');
  const g = new Game({ units: [bl, en, en2, other], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 3, stratagems: [] }); g.notify = async () => {}; g.players[0].detachment = 'Bastion Task Force';
  g.askFn = async (k, p, pl, d) => k === 'selectEnemyUnit' ? pl.units[1] : d(); require('../detrules').install(g);
  await g.trigger('startOfBattle');
  ok(E.eligible(bl, 'shoot', 'fellback') && E.eligible(bl, 'declare a charge', 'advanced'), 'BATTLELINE puede disparar/cargar tras Advance/Fall Back');
  bl.flags.hitUnits = new Set([en, en2]); await g.trigger('unitAttacksDone', bl);
  ok(en2.flags.auspexScanned && !en.flags.auspexScanned, 'solo la unidad elegida queda auspex scanned');
  const atk = { S: 4, AP: 0, D: 1, skill: 3 }; E.modifyAttack(g, other, en2, { name: 'x', abilities: [] }, atk, false, other.models[0]);
  ok(atk.rrHit === 'ones', 'ADEPTUS ASTARTES repite impactos de 1 contra la unidad auspex scanned');
  const atk2 = { S: 4, AP: 0, D: 1, skill: 3 }; E.modifyAttack(g, other, en, { name: 'x', abilities: [] }, atk2, false, other.models[0]); ok(!atk2.rrHit, 'no contra otra unidad');
  // Estratagemas dependientes
  { const S = require('../stratagems_11e.json'); const par = n => E.parseEffect(S.find(s => s.name === n && s.detachment === 'Bastion Task Force').effect);
    for (const n of ['Shock Bombardment', 'Guided Disruption', 'Light Of Vengeance', 'Codex Discipline', 'Heresy Undone']) ok(!par(n).unparsed.length, 'parse ' + n);
    // Shock Bombardment sobre las unidades escaneadas por bl este turno
    const eff = { ops: par('Shock Bombardment').ops.map(o => ({ ...o })), target: bl, player: 0, stratagem: 'Shock Bombardment', undo: [], turn: g.turn }; await E.applyAsync(g, eff);
    const a3 = { S: 4, AP: 0, D: 1, skill: 3 }; E.modifyAttack(g, en2, other, { name: 'x', abilities: [] }, a3, false, en2.models[0]); ok(a3.hitMod === -1, 'suppressed: −1 a impactar a los ataques de la unidad escaneada: ' + a3.hitMod);
    // Guided Disruption no afecta a MONSTER/VEHICLE; sí a infantería: −2 M
    const m0 = en2.models[0].prof.M; const eff2 = { ops: par('Guided Disruption').ops.map(o => ({ ...o })), target: bl, player: 0, stratagem: 'Guided Disruption', undo: [], turn: g.turn }; await E.applyAsync(g, eff2);
    ok(g.activeEffects.some(e => e.target === en2 && /Guided Disruption/.test(e.stratagem) && e.ops.some(o => o.k === 'unit.moveBonus' && o.n === -2) && e.ops.some(o => o.k === 'unit.chargeMod' && o.n === -2)), 'pinned: −2 M y −2 a la carga sobre la unidad escaneada'); ok(!g.activeEffects.some(e => e.target === en && /Guided Disruption/.test(e.stratagem)), 'la no escaneada no queda pinned');
    // Codex Discipline: repetir 1 de herir solo contra unidad escaneada
    const eff3 = { ops: par('Codex Discipline').ops.map(o => ({ ...o })), target: other, player: 0, stratagem: 'Codex Discipline', undo: [], turn: g.turn }; (g.activeEffects ||= []).push(eff3); E.applyOps(g, eff3);
    const b1 = { S: 4, AP: 0, D: 1, skill: 3 }, b2 = { S: 4, AP: 0, D: 1, skill: 3 }; E.modifyAttack(g, other, en2, { name: 'x', abilities: [] }, b1, false, other.models[0]); E.modifyAttack(g, other, en, { name: 'x', abilities: [] }, b2, false, other.models[0]);
    ok(b1.rrWound === 1 || b1.rrWound === 'ones', 'rr herir 1 vs escaneada: ' + b1.rrWound); ok(!b2.rrWound, 'no vs no escaneada'); }
  // Heresy Undone: tras Advance los objetivos deben estar auspex scanned
  { other.flags.scannedOnlyAfterMove = true; g.tf(other).advanced = true; ok(g.targetBanned(other, en, 'shoot') === true && g.targetBanned(other, en2, 'shoot') === false, 'Heresy Undone limita objetivos a unidades escaneadas'); }
  console.log('bastion ok');
} catch (e) { console.error(e); process.exit(1); } })();
