// Necrons Annihilation Legion / Cursed Legion: NEKROSOR AMMENTAR tiene Strategic Commander (+1 CP al inicio de ronda si es tu WARLORD) · Methodical Brutality sin efecto secundario (v1.7)
const R = require('../roster'), { Game, U } = require('../index'), D = require('../detrules'), db = R.loadDB();
const ok = (c, m) => { if (!c) throw new Error(m); };
(async () => { try {
  for (const det of ['Annihilation Legion', 'Cursed Legion']) {
    const nk = R.makeUnit(db, 'NEKROSOR AMMENTAR', { owner: 0 }), en = R.makeUnit(db, 'INTERCESSOR SQUAD', { owner: 1 });
    for (const u of [nk, en]) { u.location = 'battlefield'; U.alive(u).forEach((m, i) => { m.x = 10 + i; m.y = 10 + (u === en ? 20 : 0); m.onBattlefield = true; }); }
    const g = new Game({ units: [nk, en], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 3, stratagems: [] }); g.notify = async () => {}; g.players[0].detachment = det;
    require('../armyrules').install(g); D.install(g); g.players[0].warlord = nk.models[0]; g.players[0].warlordUnit = nk; g.players[0].cp = 0;
    await g.trigger('startOfBattle'); ok(nk.flags.strategicCommander === true, det + ': flag Strategic Commander');
    g.round = 2; await g.trigger('startOfRound', 2); ok(g.players[0].cp === 1, det + ': +1 CP al inicio de ronda como WARLORD: ' + g.players[0].cp); }
  const S = require('../stratagems_11e.json').find(s => /^methodical brutality$/i.test(s.name)); ok(S && !/SECONDARY EFFECT/i.test(S.effect), 'Methodical Brutality sin efecto secundario');
  console.log('nekrosor_sc ok');
} catch (e) { console.error(e); process.exit(1); } })();
