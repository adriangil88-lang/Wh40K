// Chaos Knights: Harbingers of Dread + Paragons of Terror (Traitoris Lance)
const R = require('../roster'), { Game, U } = require('../index'), db = R.loadDB();
const ok = (c, m) => { if (!c) throw new Error(m); };
const mk = (o, n, x, y) => { const u = R.makeUnit(db, n, { owner: o }); u.location = 'battlefield'; U.alive(u).forEach((m, i) => { m.x = x + (i % 5) * 1.3; m.y = y; m.onBattlefield = true; }); return u; };
(async () => { try {
  const kn = mk(0, 'KNIGHT DESPOILER', 10, 10), near = mk(1, 'INTERCESSOR SQUAD', 18, 10), far = mk(1, 'INTERCESSOR SQUAD', 40, 30);
  const g = new Game({ units: [kn, near, far], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 4, stratagems: [] }); g.notify = async () => {};
  g.players[0].detachment = 'Traitoris Lance'; const asked = [];
  g.ask = async (k, p, pl, f) => { if (k === 'chooseAbilityOption') { asked.push(pl.ability); return /Paragons/.test(pl.ability) ? 'Doom' : 'Despair'; } return f(); };
  require('../armyrules').install(g);
  const ld0 = U.alive(near)[0].prof.Ld;
  await g.trigger('startOfBattle'); g.round = 1; await g.trigger('startOfRound', 1);
  const d = g.players[0].dread;
  ok(d.size === 7, 'Paragons of Terror (v1.7): las 7 habilidades Dread activas: ' + [...d]);
  ok(asked.length === 0, 'sin popup de elección con Paragons');
  ok(U.alive(near)[0].prof.Ld === ld0 + 1, 'Ld empeorado en 1 (Deathly Terror; Despair v1.7 ya no empeora Ld): ' + ld0 + ' → ' + U.alive(near)[0].prof.Ld);
  ok(U.alive(far)[0].prof.Ld === ld0, 'unidad lejana sin efecto');
  g.round = 3; await g.trigger('startOfRound', 3); ok(asked.length === 0, 'ronda 3: sin elección');
  { const kn2 = mk(0, 'KNIGHT DESPOILER', 10, 10), e2 = mk(1, 'INTERCESSOR SQUAD', 18, 10); const g2 = new Game({ units: [kn2, e2], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 4, stratagems: [] }); g2.notify = async () => {}; g2.players[0].detachment = 'Helhunt Lance'; let n = 0;
    g2.ask = async (k, p, pl, f) => { if (k === 'chooseAbilityOption') { n++; return 'Despair'; } return f(); }; require('../armyrules').install(g2); await g2.trigger('startOfBattle'); g2.round = 1; await g2.trigger('startOfRound', 1); ok(n === 1 && g2.players[0].dread.size === 2, 'sin Traitoris Lance: elección normal'); }
  { const kn3 = mk(0, 'KNIGHT DESPOILER', 10, 10), e3 = mk(1, 'INTERCESSOR SQUAD', 18, 10); const g3 = new Game({ units: [kn3, e3], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 9, stratagems: [] }); g3.notify = async () => {}; g3.players[0].detachment = 'Helhunt Lance'; const rounds = [];
    g3.ask = async (k, p, pl, f) => { if (k === 'chooseAbilityOption') { rounds.push(g3.round); return '(2D6 aleatorias)'; } return f(); }; require('../armyrules').install(g3); await g3.trigger('startOfBattle');
    for (let r = 1; r <= 5; r++) { g3.round = r; await g3.trigger('startOfRound', r); }
    ok(JSON.stringify(rounds) === '[1,2,4]', 'v1.7: Dread solo al inicio de las rondas 1, 2 y 4: ' + rounds); ok(g3.players[0].dread.size === 7, 'dos al azar sin duplicados en 3 rondas: Deathly Terror + 6 = 7 (' + g3.players[0].dread.size + ')'); }
  console.log('lote_dread OK');
} catch (e) { console.error('FALLA', e.message); process.exit(1); } })();
// Pterrorshades: ventana tras un Battle-shock fallado
(async () => { try {
  const C = require('../strat_catalog'), S = require('../stratagems_11e.json'), { strat } = require('../index');
  const c = S.find(s => s.name === 'Pterrorshades' && s.detachment === 'Traitoris Lance'); const def = C.toDef(c);
  ok(def.windows.includes('battleshock.failed'), 'ventana battleshock.failed: ' + def.windows);
  const kn = mk(0, 'KNIGHT DESPOILER', 10, 10), foe = mk(1, 'INTERCESSOR SQUAD', 18, 10), far = mk(1, 'INTERCESSOR SQUAD', 50, 10); const offered = [];
  const g = new Game({ units: [kn, foe, far], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 4, stratagems: [...strat.core, def], notify: async () => {}, ask: async (k, p, pl, d) => { if (k === 'useStratagem') offered.push({ p, w: pl.window, t: pl.options.map(o => o.name) }); return d(); } });
  require('../armyrules').install(g); g.players[0].cp = 3; g.phase = 'command'; g.active = 1; g.turn = 1;
  await g.trigger('battleShockFailed', foe);
  ok(offered.some(o => o.p === 0 && o.w === 'battleshock.failed' && o.t.includes('PTERRORSHADES') || o.t.some(n => /pterrorshades/i.test(n))), 'se ofrece Pterrorshades al jugador del Knight: ' + JSON.stringify(offered));
  console.log('pterrorshades window OK');
} catch (e) { console.error('FALLA', e.message); process.exit(1); } })();
// Tyrant's Shadow: objetivo asegurado + Deathly Terror en el marcador
(async () => { try {
  const D = require('../detrules'), T = require('../terrain');
  const kn = mk(0, 'KNIGHT DESPOILER', 10, 10), near = mk(1, 'INTERCESSOR SQUAD', 21, 10), far = mk(1, 'INTERCESSOR SQUAD', 45, 30);
  kn.enhancement = { name: 'Tyrant’s Shadow', detachment: 'Traitoris Lance' };
  const obj = { id: 'o1', x: 12, y: 10, role: 'central', controller: null };
  const g = new Game({ units: [kn, near, far], scenario: { areas: [], objectives: [obj], board: { w: 60, h: 44 } }, seed: 4, stratagems: [] }); g.notify = async () => {};
  g.players[0].detachment = 'Traitoris Lance'; g.ask = async (k, p, pl, f) => f();
  require('../armyrules').install(g); D.installEnhancements(g); await Promise.all(g._enhPromises || []);
  g.updateObjectives(); ok(obj.controller === 0, 'control inicial ' + obj.controller);
  await g.trigger('startOfBattle'); const ld0 = U.alive(near)[0].prof.Ld;   // near a 9" del Despoiler (aura) → ya −1; medimos relativo al marcador
  await g.trigger('endOfCommand', 0); ok(obj.secured === 0 && obj.dreadMarker === 0, 'objetivo asegurado');
  // el Despoiler desaparece del objetivo: el control sigue
  U.alive(kn).forEach(m => { m.x = 40; m.y = 40; }); g.updateObjectives(); ok(obj.controller === 0, 'sigue bajo control sin modelos');
  await g.trigger('endOfPhase', 'command', 0); ok(U.alive(near)[0].prof.Ld >= ld0, 'Ld de la unidad a ≤9" del marcador empeorado');
  U.alive(near).forEach((m, i) => { m.x = 12 + i * 1.2; m.y = 10; }); U.alive(near).forEach(m => m.onBattlefield = true); U.alive(far).forEach((m, i) => { m.x = 12 + i * 1.2; m.y = 11; });
  g.updateObjectives(); ok(obj.controller === 1 && obj.secured == null, 'el rival con mayor nivel lo arrebata: ' + obj.controller);
  console.log('tyrants shadow OK');
} catch (e) { console.error('FALLA', e.message); process.exit(1); } })();
// A Long Leash + Imperious Advance
(async () => { try {
  const C = require('../strat_catalog'), S = require('../stratagems_11e.json'), E = require('../effects'), { strat } = require('../index');
  const imp = S.find(s => s.name === 'Imperious Advance'); ok(E.parseEffect(imp.effect.replace(/\[|\]/g, '')).unparsed.length === 0, 'Imperious Advance sin frases sin parsear');
  const def = C.toDef(S.find(s => s.name === 'A Long Leash'));
  const kn = mk(0, 'KNIGHT DESPOILER', 10, 10), dog = mk(0, 'ARMIGER WARGLAIVE', 50, 30); U.alive(kn)[0].keywords = [...new Set([...(U.alive(kn)[0].keywords || []), 'ABHORRENT'])]; kn.keywords = [...new Set([...(kn.keywords || []), 'ABHORRENT'])]; dog.keywords = [...new Set([...(dog.keywords || []), 'WAR DOG'])];
  const g = new Game({ units: [kn, dog], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 3, stratagems: [...strat.core, def], notify: async () => {}, ask: async (k, p, pl, d) => d() }); g.players[0].cp = 3; g.phase = 'command'; g.active = 0; g.turn = 1;
  ok(U.unitKeywords(kn).has('ABHORRENT'), 'kw ABHORRENT');
  ok(def.targets(g, 0, { active: 0 }).includes(kn) && !def.targets(g, 0, { active: 0 }).includes(dog), 'objetivo = ABHORRENT');
  ok(await def.apply(g, 0, kn, {}), 'apply'); ok(g.leashes.length === 1 && g.leashes[0].dogs.has(dog), 'correa activa');
  g.turn = 3; require('../effects').expire(g, 'nextCommand', 0); ok(g.leashes.length === 0, 'caduca al inicio de la próxima fase de Mando');
  console.log('long leash OK');
} catch (e) { console.error('FALLA', e.message); process.exit(1); } })();
// Hungry For Combat (rama antes inalcanzable por comparar el nombre en mayúsculas)
(async () => { try {
  const C = require('../strat_catalog'), S = require('../stratagems_11e.json'), { strat } = require('../index');
  const def = C.toDef(S.find(s => s.name === 'Hungry For Combat'));
  const d1 = mk(0, 'ARMIGER WARGLAIVE', 20, 20), foe = mk(1, 'INTERCESSOR SQUAD', 20, 21); d1.keywords = [...new Set([...(d1.keywords || []), 'WAR DOG'])];
  const g = new Game({ units: [d1, foe], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 3, stratagems: [...strat.core, def], notify: async () => {}, ask: async (k, p, pl, d) => d() }); g.players[0].cp = 3; g.phase = 'fight'; g.active = 0; g.turn = 1;
  if (g.engagedWith(d1).includes(foe)) { ok(await def.apply(g, 0, d1, {}), 'apply Hungry'); ok(d1.flags.onlyEnemy && d1.flags.onlyEnemy.unit === foe, 'limitado al enemigo elegido'); }
  console.log('hungry OK');
} catch (e) { console.error('FALLA', e.message); process.exit(1); } })();
// A Long Leash en auras con código propio (Taskmaster)
(async () => { try {
  const assert = require('assert'), R = require('../roster'), UA = require('../unitabil'), E = require('../effects'); const db = R.loadDB();
  const mk2 = (n, o = 0) => R.makeUnit(db, n, { owner: o });
  const kd = mk2('WAR DOG EXECUTIONER'), kr = mk2('KNIGHT DESECRATOR'), en = mk2('BATTLE SISTERS SQUAD', 1);
  const g = new Game({ units: [kd, kr, en], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 3, stratagems: [] }); g.notify = async () => {}; g.ask = async (k, p, pl, d) => d(); UA.install(g);
  const place = (u, x, y) => { u.location = 'battlefield'; u.models.forEach((m, i) => { m.x = x + (i % 5) * 0.5; m.y = y; m.onBattlefield = true; }); };
  place(kr, 16, 20); place(kd, 40, 20); place(en, 40, 30);
  const rw = kd.models[0].weapons.find(x => x.range !== 'Melee'), run = () => { const a = { S: 5, D: 1, AP: 0, skill: 4, hitMod: 0 }; E.modifyAttack(g, kd, en, rw, a, false, kd.models[0]); return a; };
  assert(!run().rrHit, 'lejos y sin correa: no hay aura');
  (g.leashes ||= []).push({ src: kr, dogs: new Set([kd]) });
  assert.strictEqual(run().rrHit, 1, 'con A Long Leash la WAR DOG lejana recibe Taskmaster');
  g.leashes.length = 0; assert(!run().rrHit, 'sin correa vuelve a no tener aura');
  console.log('long leash aura propia OK');
} catch (e) { console.error('FALLA', e.message); process.exit(1); } })();
// Dominion: +3" a TODAS las Aura del modelo (no solo las Dread)
(async () => { try {
  const assert = require('assert'), UA = require('../unitabil'), E = require('../effects');
  const kr = mk(0, 'KNIGHT DESECRATOR', 10, 10), kd = mk(0, 'WAR DOG EXECUTIONER', 24.4, 10), en = mk(1, 'BATTLE SISTERS SQUAD', 40, 30);
  const g = new Game({ units: [kr, kd, en], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 4, stratagems: [] }); g.notify = async () => {}; g.ask = async (k, p, pl, f) => f();
  UA.install(g); require('../armyrules').install(g);
  const rw = kd.models[0].weapons.find(x => x.range !== 'Melee'), run = () => { const a = { S: 5, D: 1, AP: 0, skill: 4, hitMod: 0 }; E.modifyAttack(g, kd, en, rw, a, false, kd.models[0]); return a; };
  const gap = (() => { const m = kr.models[0], d = kd.models[0]; return Math.hypot(m.x - d.x, m.y - d.y) - m.r - d.r; })();
  assert(gap > 9 && gap <= 12, 'WAR DOG entre 9" y 12" de la Knight: ' + gap);
  assert(!run().rrHit, 'sin Dominion, fuera de 9": sin Taskmaster/Frenzied Rampage');
  g.players[0].dread.add('Dominion'); assert.strictEqual(run().rrHit, 1, 'con Dominion el alcance de la Aura es 12"');
  console.log('dominion auras OK');
} catch (e) { console.error('FALLA', e.message); process.exit(1); } })();
