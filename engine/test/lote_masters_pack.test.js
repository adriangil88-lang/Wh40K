// Helhunt Lance · Masters of the Pack (v1.7): basta UN modelo WAR DOG dentro del alcance del Aura
const assert = require('assert'); const R = require('../roster'), { Game } = require('../index'), UA = require('../unitabil'), U = require('../unit'), E = require('../effects'); const db = R.loadDB();
(async () => { const mk = (n, o = 0) => R.makeUnit(db, n, { owner: o }); const kd = mk('WAR DOG EXECUTIONER'), kr = mk('KNIGHT DESECRATOR'), en = mk('BATTLE SISTERS SQUAD', 1);
  const g = new Game({ units: [kd, kr, en], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 3, stratagems: [] }); g.notify = async () => {}; g.ask = async (k, p, pl, d) => d(); UA.install(g);
  const place = (u, x, y) => { u.location = 'battlefield'; u.models.forEach((m, i) => { m.x = x + (i % 5) * 0.5; m.y = y; m.onBattlefield = true; }); };
  place(en, 40, 30); place(kr, 20, 20);
  const rw = kr.models[0].weapons.find(x => x.range !== 'Melee'); const run = () => { const a = { S: 5, D: 1, AP: 0, skill: 3, hitMod: 0 }; E.modifyAttack(g, kr, en, rw, a, false, kr.models[0]); return a; };
  const n = U.alive(kd).length; assert(n >= 1);
  place(kd, 24, 20); assert(!run().rrHit, 'sin Helhunt Lance el Desecrator no se beneficia de su propia Aura');
  g.helhunt = { 0: true }; assert.strictEqual(run().rrHit, 1, 'con Helhunt Lance y un modelo WAR DOG a ≤9" se aplica a sí mismo (v1.7: uno basta)');
  place(kd, 50, 20); assert(!run().rrHit, 'WAR DOG fuera de alcance: no');
  console.log('masters_pack ok'); })().catch(e => { console.error(e); process.exit(1); });
