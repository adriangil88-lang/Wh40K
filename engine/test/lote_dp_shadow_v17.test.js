// v1.7: Shadow Legion · Disciples of Be'lakor — Dark Pacts aunque la Facción no sea HERETIC ASTARTES; Despair/Darkness (Harbingers)
const R = require('../roster'), { Game, U } = require('../index'), db = R.loadDB();
const ok = (c, m) => { if (!c) throw new Error(m); };
const mk = (o, n, x, y) => { const u = R.makeUnit(db, n, { owner: o }); u.location = 'battlefield'; U.alive(u).forEach((m, i) => { m.x = x + (i % 5) * 1.3; m.y = y; m.onBattlefield = true; }); return u; };
(async () => { try {
  const bel = mk(0, 'BE’LAKOR', 10, 10), leg = mk(0, 'LEGIONARIES', 14, 10), foe = mk(1, 'INTERCESSOR SQUAD', 30, 10);
  const g = new Game({ units: [bel, leg, foe], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 5, stratagems: [] }); g.notify = async () => {};
  g.players[0].detachment = 'Shadow Legion'; const asks = [];
  g.ask = async (k, p, pl, f) => { if (k === 'darkPact') { asks.push(pl.unit.name); return true; } if (k === 'selectPactAbility') return 'LETHAL HITS'; return f(); };
  require('../detrules').install(g); require('../armyrules').install(g);
  await g.trigger('startOfBattle');
  ok(leg.flags.darkPactsGranted && bel.flags.darkPactsGranted, 'UNDIVIDED recibe Dark Pacts');
  const hp0 = bel.models[0].wounds; await g.trigger('unitSelectedToShoot', bel, 0);
  ok(asks.includes('BE’LAKOR'), 'Be’lakor puede hacer un Dark Pact'); ok(bel.models[0].wounds === hp0 && bel.flags.pactOk, 'Be’lakor supera automáticamente el test');
  await g.trigger('unitSelectedToShoot', leg, 0); ok(asks.includes('LEGIONARIES'), 'Legionaries pueden hacer un Dark Pact con Facción LEGIONES DAEMONICA/Shadow Legion');
  console.log('dp shadow v1.7 ok');
} catch (e) { console.error('FALLA', e.message); process.exit(1); } })();
