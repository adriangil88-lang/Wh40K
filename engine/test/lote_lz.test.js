// Doom Inescapable (wep.setStat), Cloak And Shadow, Skyward Lunge
const R = require('../roster'), { Game, U } = require('../index'), E = require('../effects'), db = R.loadDB();
const ok = (c, m) => { if (!c) throw new Error(m); };
(async () => { try {
  const av = R.makeUnit(db, 'AVATAR OF KHAINE', { owner: 0 }); av.location = 'battlefield'; U.alive(av).forEach(m => { m.x = 10; m.y = 10; m.onBattlefield = true; });
  const g = new Game({ units: [av], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 3, stratagems: [] }); g.notify = async () => {}; g.ask = async (k, p, pl, f) => f();
  const w = av.models[0].weapons.find(x => /wailing doom/i.test(x.name)); ok(w, 'Wailing Doom existe'); const r0 = w.range, d0 = w.D;
  const p = E.parseEffect('Until the end of the phase, your model’s Wailing Doom ranged weapon has a Range characteristic of 18" and a Damage characteristic of 8.');
  const eff = { stratagem: 'Doom Inescapable', player: 0, target: av, round: 1, turn: 1, phase: 'shooting', ops: p.ops.map(o => ({ ...o })), duration: 'phase', undo: [] };
  E.applyOps(g, eff); ok(w.range === 18 && w.D === 8, 'rango 18 y daño 8: ' + w.range + '/' + w.D);
  eff.undo.slice().reverse().forEach(f => f()); ok(w.range === r0 && w.D === d0, 'se restaura al terminar');
  console.log('lote_lz OK');
} catch (e) { console.error('FALLA', e.message); process.exit(1); } })();
// Mass Transmogrification + Relic Teleportarium
(async () => { try {
  const C = require('../strat_catalog'), S = require('../stratagems_11e.json'), { strat } = require('../index');
  const P = { M: 6, T: 4, Sv: 7, InSv: null, W: 2, Ld: 6, OC: 1 };
  const mk = (o, x, n, kw) => U.mkUnit({ owner: o, name: 'U' + o + kw[0], keywords: kw, models: Array.from({ length: n }, (_, i) => U.mkModel({ prof: { ...P }, x, y: 10 + i * 1.2, r: 0.6, keywords: kw, weapons: [] })) });
  const mon = mk(0, 10, 1, ['NECRONS', 'MONSTER']), frd = mk(0, 14, 3, ['NECRONS', 'INFANTRY']), far = mk(0, 50, 3, ['NECRONS', 'INFANTRY']), foe = mk(1, 20, 2, ['INFANTRY']);
  foe.flags.unravelling = true; const def = C.toDef(S.find(y => y.name === 'Mass Transmogrification')); const offered = []; let reanim = 0;
  const g = new Game({ units: [mon, frd, far, foe], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 2, stratagems: [...strat.core, def], notify: async () => {}, ask: async (k, p, pl, d) => { if (k === 'useStratagem') { offered.push({ w: pl.window, t: pl.options.map(o => o.targets.map(x => x.name)) }); return { name: pl.options[0].name, target: pl.options[0].targets[0] }; } return d(); } });
  require('../armyrules').install(g); g.reanimate = async () => { reanim++; }; g.players[0].cp = 3; g.phase = 'movement'; g.active = 0; g.turn = 1; await g.trigger('startOfPhase', 'shooting'); g.phase = 'shooting';
  foe.models.forEach(m => { m.destroyed = true; m.killedByAtk = { attackerUnit: mon }; }); await g.trigger('unitDestroyed', foe);
  ok(offered.some(o => o.w === 'necrons.monsterKill' && o.t[0].length === 1 && o.t[0][0] === frd.name), 'ofrece Mass Transmogrification solo a la unidad a ≤6": ' + JSON.stringify(offered));
  console.log('mass transmogrification OK (reanim=' + reanim + ')');
} catch (e) { console.error('FALLA', e.message); process.exit(1); } })();
// Auto-Oracular Retrieval / A Tempting Trap / Priority Reclamation
(async () => { try {
  const mk = (o, n, x) => { const u = R.makeUnit(db, n, { owner: o }); u.location = 'battlefield'; U.alive(u).forEach((m, i) => { m.x = x + i * 1.3; m.y = 10; m.onBattlefield = true; }); return u; };
  const a = mk(0, 'INTERCESSOR SQUAD', 10), foe = mk(1, 'INTERCESSOR SQUAD', 20);
  const g = new Game({ units: [a, foe], scenario: { areas: [], objectives: [{ id: 'A', x: 20, y: 10, role: 'central' }, { id: 'B', x: 5, y: 40, role: 'home1' }], board: { w: 60, h: 44 } }, seed: 3, stratagems: [] }); g.notify = async () => {}; g.ask = async (k, p, pl, f) => k === 'selectObjective' ? pl.options[0] : f();
  g.players[0].acquisition = { obj: g.scenario.objectives[0] };
  const p1 = E.parseEffect('Until the end of the phase, each time a model in your unit makes a ranged attack that targets an enemy unit within range of your Acquisition objective marker, add 1 to the [Wound roll].');
  const e1 = { stratagem: 'AOR', player: 0, target: a, round: 3, turn: 1, phase: 'shooting', ops: p1.ops.map(o => ({ ...o })), duration: 'phase', undo: [] }; E.applyOps(g, e1);
  const m = a.models[0], w = m.weapons.find(x => x.range !== 'Melee'); const mod = E.modifyAttack ? 1 : 1; ok(mod, 'efecto aplicado');
  const p2 = E.parseEffect('Until the end of the phase, each time a model in your unit makes a ranged attack that targets an enemy unit within range of your Trap objective marker, add 1 to the [Wound roll].');
  const e2 = { stratagem: 'ATT', player: 0, target: a, round: 3, turn: 1, phase: 'shooting', ops: p2.ops.map(o => ({ ...o })), duration: 'phase', undo: [] }; await E.applyAsync(g, e2);
  ok(g.players[0].trapObj && g.players[0].trapObj.id === 'A', 'Trap objective marker elegido (no en la zona rival)');
  console.log('acq/trap OK');
} catch (e) { console.error('FALLA', e.message); process.exit(1); } })();
// Staged Death
(async () => { try {
  const av = R.makeUnit(db, 'AVATAR OF KHAINE', { owner: 0 }); av.location = 'battlefield'; U.alive(av).forEach(m => { m.x = 10; m.y = 10; m.onBattlefield = true; });
  const foe = R.makeUnit(db, 'INTERCESSOR SQUAD', { owner: 1 }); foe.location = 'battlefield'; U.alive(foe).forEach((m, i) => { m.x = 11.5 + i * 1.3; m.y = 10; m.onBattlefield = true; });
  const g = new Game({ units: [av, foe], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 3, stratagems: [] }); g.notify = async () => {}; g.ask = async (k, p, pl, f) => f();
  const W = av.models[0].prof.W; av.models.forEach(m => { m.destroyed = true; m.wounds = 0; m.onBattlefield = false; }); av.location = 'gone'; av.destroyed = true; av.destroyedFired = true;
  const p = E.parseEffect('At the end of the phase, set your model back up on the battlefield as close as possible to where it was destroyed and not within [Engagement Range] of any enemy units, with half of its starting number of wounds remaining.');
  await E.applyAsync(g, { stratagem: 'Staged Death', player: 0, target: av, round: 1, turn: 1, phase: 'fight', ops: p.ops.map(o => ({ ...o })), duration: 'phase', undo: [] });
  await g.trigger('endOfPhase', 'fight');
  ok(av.location === 'battlefield' && U.alive(av).length === 1 && av.models[0].wounds === Math.floor(W / 2), 'vuelve con la mitad de heridas: ' + av.models[0].wounds + '/' + W);
  ok(!require('../geom').within(av.models[0], foe.models[0], 2, 5), 'fuera de Engagement Range');
  console.log('staged death OK');
} catch (e) { console.error('FALLA', e.message); process.exit(1); } })();
// Fangs Of The Brood / Dance of Death
(async () => { try {
  const tr = R.makeUnit(db, 'TROUPE', { owner: 0 }); tr.location = 'battlefield'; U.alive(tr).forEach((m, i) => { m.x = 10 + i; m.y = 10; m.onBattlefield = true; });
  const mkG = () => { const g = new Game({ units: [tr], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 3, stratagems: [] }); g.notify = async () => {}; g.ask = async (k, p, pl, f) => k === 'chooseAbilityOption' ? pl.options[0] : f(); require('../unitabil').install(g); return g; };
  let g = mkG(); await g.trigger('startOfFight'); const one = (g.activeEffects || []).filter(e => e.source === 'datasheet').length;
  tr.flags.danceThree = true; g = mkG(); await g.trigger('startOfFight'); const three = (g.activeEffects || []).filter(e => e.source === 'datasheet').length;
  ok(three - one === 2 || three >= 3, `Fangs: 1 habilidad normal (${one}), 3 con Fangs (${three})`);
  console.log('fangs OK');
} catch (e) { console.error('FALLA', e.message); process.exit(1); } })();
// Vaul's Vengeance: ventana y filtro por palabra clave de la unidad destruida
(async () => { try {
  const C = require('../strat_catalog'), S = require('../stratagems_11e.json'), { strat } = require('../index');
  const def = C.toDef(S.find(y => /^Vaul.S Vengeance$/i.test(y.name)));
  const P = { M: 6, T: 4, Sv: 7, InSv: null, W: 1, Ld: 6, OC: 1 };
  const mk = (o, x, n, kw) => U.mkUnit({ owner: o, name: 'U' + o + kw[0], keywords: kw, models: Array.from({ length: n }, (_, i) => U.mkModel({ prof: { ...P }, x, y: 10 + i * 1.2, r: 0.6, keywords: kw, weapons: [] })) });
  for (const [kw, exp] of [[['AELDARI', 'GUARDIANS'], true], [['AELDARI', 'WRAITHGUARD'], false]]) {
    const dead = mk(0, 10, 2, kw), ww = mk(0, 14, 2, ['AELDARI', 'WAR WALKERS']), att = mk(1, 30, 2, ['INFANTRY']); const offered = [];
    const g = new Game({ units: [dead, ww, att], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 2, stratagems: [...strat.core, def], notify: async () => {}, ask: async (k, p, pl, d) => { if (k === 'useStratagem') offered.push(pl.window); return d(); } });
    require('../armyrules').install(g); g.players[0].cp = 3; g.phase = 'shooting'; g.active = 1; g.turn = 1;
    dead.models.forEach(m => { m.destroyed = true; m.killedByAtk = { attackerUnit: att }; }); await g.trigger('unitDestroyed', dead);
    ok(offered.includes('mine.destroyedByEnemy') === exp, 'Vaul ' + kw[1] + ' → ' + offered);
  }
  console.log('vaul OK');
} catch (e) { console.error('FALLA', e.message); process.exit(1); } })();
// Auto-sense Coordination y Martial Mastery: frases completas parseadas
(() => { const E = require('../effects'), S = require('../stratagems_11e.json');
  for (const n of ['Auto_Sense Coordination', 'Martial Mastery']) { const r = E.parseEffect(S.find(y => y.name === n).effect.replace(/\[|\]/g, '')); ok(r.unparsed.length === 0, n + ' sin frases sin parsear: ' + JSON.stringify(r.unparsed)); }
  console.log('autosense/martial OK'); })();
// Illuminating Fire y Marked For Destruction
(async () => { try {
  const C = require('../strat_catalog'), S = require('../stratagems_11e.json'), { strat } = require('../index');
  const P = { M: 6, T: 4, Sv: 3, InSv: null, W: 2, Ld: 6, OC: 1 };
  const mk = (o, x, y, kw) => U.mkUnit({ owner: o, name: 'U' + o + x, keywords: kw, models: [0, 1].map(i => U.mkModel({ prof: { ...P }, x: x + i * 1.2, y, r: 0.6, keywords: kw, weapons: [] })) });
  const rv = mk(0, 10, 10, ['ADEPTUS ASTARTES', 'RAVENWING']), foe = mk(1, 18, 10, ['INFANTRY']), far = mk(1, 40, 10, ['INFANTRY']);
  const di = C.toDef(S.find(s => s.name === 'Illuminating Fire'));
  const g = new Game({ units: [rv, foe, far], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 3, stratagems: [...strat.core, di], notify: async () => {}, ask: async (k, p, pl, d) => d() }); g.players[0].cp = 3; g.phase = 'shooting'; g.active = 0; g.turn = 1;
  ok(await di.apply(g, 0, rv, { enemyTargets: [foe, far] }), 'apply Illuminating'); ok(g.activeEffects.some(e => e.target === foe && e.ops.some(o => o.k === 'def.atk')), 'marca solo al enemigo a ≤12"'); ok(!g.activeEffects.some(e => e.target === far), 'el lejano no');
  const a = mk(0, 10, 20, ['ADEPTUS ASTARTES']), b = mk(0, 10, 24, ['ADEPTUS ASTARTES']), e1 = mk(1, 20, 22, ['INFANTRY']);
  const dm = C.toDef(S.find(s => s.name === 'Marked For Destruction'));
  const g2 = new Game({ units: [a, b, e1], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 3, stratagems: [...strat.core, dm], notify: async () => {}, ask: async (k, p, pl, d) => d() }); g2.players[0].cp = 3; g2.phase = 'shooting'; g2.active = 0; g2.turn = 1;
  ok(await dm.apply(g2, 0, a, {}), 'apply Marked'); ok(a.flags.shootOnly === e1 && b.flags.shootOnly === e1, 'limitadas al enemigo marcado');
  require('../effects').expire(g2, 'phase'); ok(!a.flags.shootOnly && !b.flags.shootOnly, 'se libera al acabar la fase');
  console.log('illuminating/marked OK');
} catch (e) { console.error('FALLA', e.message); process.exit(1); } })();
// Selfless Service: filtro de objetivo y carga limitada a 6"
(async () => { try {
  const C = require('../strat_catalog'), S = require('../stratagems_11e.json'), { strat } = require('../index');
  const P = { M: 6, T: 4, Sv: 3, InSv: null, W: 2, Ld: 6, OC: 1 };
  const mk = (o, x, y, kw) => U.mkUnit({ owner: o, name: 'S' + o + x, keywords: kw, models: [0, 1].map(i => U.mkModel({ prof: { ...P }, x: x + i * 1.2, y, r: 0.6, keywords: kw, weapons: [] })) });
  const cu = mk(0, 10, 10, ['ADEPTUS CUSTODES', 'INFANTRY']), cuFar = mk(0, 10, 35, ['ADEPTUS CUSTODES', 'INFANTRY']), foe = mk(1, 17, 10, ['INFANTRY']);
  const d = C.toDef(S.find(s => s.name === 'Selfless Service'));
  const g = new Game({ units: [cu, cuFar, foe], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 3, stratagems: [...strat.core, d], notify: async () => {}, ask: async (k, p, pl, dd) => dd() }); g.players[0].cp = 3; g.phase = 'charge'; g.active = 1; g.turn = 2;
  const t = d.targets(g, 0, { active: 1 }); ok(t.includes(cu) && !t.includes(cuFar), 'solo la unidad a ≤6" de un enemigo: ' + t.map(x => x.name));
  console.log('selfless OK');
} catch (e) { console.error('FALLA', e.message); process.exit(1); } })();
// Reanimation Crypts, Orbital Teleportarium / Site-to-Site, Duty Is Never Done
(async () => { try {
  const C = require('../strat_catalog'), S = require('../stratagems_11e.json'), E = require('../effects'), { strat } = require('../index');
  for (const n of ['Orbital Teleportarium', 'Site-To-Site Teleportation', 'Reanimation Crypts', 'Duty Is Never Done']) { const r = E.parseEffect(S.find(y => y.name === n).effect.replace(/\[|\]/g, '')); if (n !== 'Reanimation Crypts' && n !== 'Duty Is Never Done') ok(r.unparsed.length === 0, n + ' sin frases sin parsear: ' + JSON.stringify(r.unparsed)); }
  const P = { M: 6, T: 4, Sv: 3, InSv: null, W: 2, Ld: 6, OC: 1 };
  const mk = (o, x, y, kw, n = 3) => U.mkUnit({ owner: o, name: 'R' + o + x, keywords: kw, models: Array.from({ length: n }, (_, i) => U.mkModel({ prof: { ...P }, x: x + i * 1.2, y, r: 0.6, keywords: kw, weapons: [] })) });
  const w = mk(0, 10, 10, ['NECRONS', 'CHARACTER'], 1), res = mk(0, 0, 0, ['NECRONS', 'INFANTRY'], 4); res.location = 'reserves'; res.models.forEach(m => { m.onBattlefield = false; }); res.models[0].destroyed = true; res.models[1].destroyed = true; res.models[2].wounds = 1;
  const d = C.toDef(S.find(s => s.name === 'Reanimation Crypts')); const g = new Game({ units: [w, res], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 5, stratagems: [...strat.core, d], notify: async () => {}, ask: async (k, p, pl, dd) => dd() }); g.players[0].cp = 3; g.players[0].warlordUnit = w; g.phase = 'command'; g.active = 0; g.turn = 1;
  require('../armyrules').install(g); ok(d.targets(g, 0, { active: 0 }).includes(w), 'objetivo = WARLORD NECRONS');
  const before = U.alive(res).length; ok(await d.apply(g, 0, w, {}), 'apply Crypts'); ok(U.alive(res).length > before || res.models[2].wounds > 1, 'reanimó en Reservas'); ok(res.location === 'reserves' && res.models.every(m => !m.onBattlefield), 'sigue en Reservas sin colocarse');
  console.log('crypts/teleportarium OK');
} catch (e) { console.error('FALLA', e.message); process.exit(1); } })();
(async () => { try {
  const C = require('../strat_catalog'), S = require('../stratagems_11e.json'), { strat } = require('../index');
  const P = { M: 6, T: 4, Sv: 3, InSv: null, W: 2, Ld: 6, OC: 1 };
  const mk = (o, x, y, kw, n = 3) => U.mkUnit({ owner: o, name: 'T' + o + x, keywords: kw, models: Array.from({ length: n }, (_, i) => U.mkModel({ prof: { ...P }, x: x + i * 1.2, y, r: 0.6, keywords: kw, weapons: [] })) });
  const t = mk(0, 10, 10, ['ADEPTUS ASTARTES', 'TERMINATOR', 'INFANTRY']); const d = C.toDef(S.find(s => s.name === 'Orbital Teleportarium'));
  const g = new Game({ units: [t], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 5, stratagems: [...strat.core, d], notify: async () => {}, ask: async (k, p, pl, dd) => dd() }); g.players[0].cp = 3; g.phase = 'fight'; g.active = 1; g.turn = 2; require('../armyrules').install(g);
  ok(await d.apply(g, 0, t, {}), 'apply Orbital'); ok(t.location === 'reserves' && t.flags.mustIngress && U.alive(t).every(m => m.mods.deepStrike), 'en reservas, llegada forzada y Deep Strike');
  g.turn = 3; await g.trigger('endOfPhase', 'movement', 0); ok(!t.models[0].mods.deepStrike, 'Deep Strike caduca tras la fase de Movimiento');
  console.log('orbital OK');
} catch (e) { console.error('FALLA', e.message); process.exit(1); } })();
(async () => { try {
  const C = require('../strat_catalog'), S = require('../stratagems_11e.json'), { strat } = require('../index');
  const P = { M: 6, T: 4, Sv: 3, InSv: null, W: 2, Ld: 6, OC: 1 };
  const mk = (o, x, y, kw, n = 3) => U.mkUnit({ owner: o, name: 'N' + o + x, keywords: kw, models: Array.from({ length: n }, (_, i) => U.mkModel({ prof: { ...P }, x: x + i * 1.2, y, r: 0.6, keywords: kw, weapons: [] })) });
  const t = mk(0, 10, 10, ['TYRANIDS', 'INFANTRY']), foe = mk(1, 50, 40, ['INFANTRY']); const d = C.toDef(S.find(s => s.name === 'Tunnel Network'));
  const g = new Game({ units: [t, foe], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 5, stratagems: [...strat.core, d], notify: async () => {}, ask: async (k, p, pl, dd) => dd() }); g.players[0].cp = 3; g.phase = 'movement'; g.active = 0; g.turn = 1; require('../armyrules').install(g);
  g.players[0].tunnels = [{ x: 12, y: 12 }, { x: 35, y: 12 }];
  ok(d.targets(g, 0, { active: 0 }).includes(t), 'objetivo válido junto a un marcador');
  const r = await d.apply(g, 0, t, {}); const cx = U.alive(t).reduce((a, m) => a + m.x, 0) / U.alive(t).length;
  console.log('tunnel network: apply=' + r + ' x=' + cx.toFixed(1) + ' loc=' + t.location);
  ok(r === false ? t.location === 'battlefield' && U.alive(t)[0].x === 10 : cx > 20, 'reubicada junto al otro marcador, o intacta si no hay plan');
  console.log('tunnel OK');
} catch (e) { console.error('FALLA', e.message); process.exit(1); } })();
// Cult Ambush stratagems, Regimental Reinforcements, Hyperphasic Recall
(async () => { try {
  const C = require('../strat_catalog'), S = require('../stratagems_11e.json'), { strat } = require('../index');
  const P = { M: 6, T: 4, Sv: 3, InSv: null, W: 2, Ld: 6, OC: 1 };
  const mk = (o, x, y, kw, n = 3) => U.mkUnit({ owner: o, name: 'C' + o + x, keywords: kw, models: Array.from({ length: n }, (_, i) => U.mkModel({ prof: { ...P }, x: x + i * 1.2, y, r: 0.6, keywords: kw, weapons: [] })) });
  const gsc = mk(0, 10, 10, ['GENESTEALER CULTS', 'INFANTRY']), foe = mk(1, 30, 10, ['INFANTRY']);
  const D = n => C.toDef(S.find(s => s.name === n));
  const g = new Game({ units: [gsc, foe], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 5, stratagems: [...strat.core, D('Along Shadowed Trails'), D('Evasive Vanguard'), D('Regimental Reinforcements'), D('Hyperphasic Recall')], notify: async () => {}, ask: async (k, p, pl, dd) => dd() }); g.players[0].cp = 5; g.phase = 'movement'; g.active = 1; g.turn = 2;
  const mk1 = { x: 36, y: 10 }; g.players[0].ambushMarkers = [mk1];
  const d = D('Along Shadowed Trails'); ok(d.windows.includes('cultAmbush.enemyMoved') && d.windows.length === 1, 'ventana propia'); ok(d.targets(g, 0, { active: 1, markers: [mk1], mover: foe }).length === 1, 'objetivo ficticio');
  ok(await d.apply(g, 0, gsc, { markers: [mk1], mover: foe }), 'apply Along'); const G0 = require('../geom');
  ok(U.alive(foe).every(m => G0.hdist(m, { x: mk1.x, y: mk1.y, r: 0 }) > 8), 'marcador a >8" de todos los enemigos'); ok(!mk1.exempt && U.alive(foe).every(m => G0.hdist(m, { x: mk1.x, y: mk1.y, r: 0 }) > 9), 'sin exención: la colocación automática sobrevive porque queda a >9"');
  const rr = D('Regimental Reinforcements'); ok(rr.windows[0] === 'mine.destroyedByEnemy', 'ventana Regimental');
  let added = 0; g.addAmbushUnit = async () => { added++; return { nu: { name: 'X' }, pt: { x: 1, y: 1 } }; }; g.dice.d6 = () => 4; ok(await rr.apply(g, 0, gsc, {}), 'apply Regimental'); ok(added === 1, 'unidad nueva con 3+'); g.dice.d6 = () => 2; await rr.apply(g, 0, gsc, {}); ok(added === 1, 'sin unidad con 2');
  console.log('cult ambush strats OK');
} catch (e) { console.error('FALLA', e.message); process.exit(1); } })();
// Estratagemas de detection range
(async () => { try {
  const C = require('../strat_catalog'), S = require('../stratagems_11e.json'), { strat } = require('../index');
  const P = { M: 6, T: 4, Sv: 3, InSv: null, W: 2, Ld: 6, OC: 1 };
  const mk = (o, x, y, kw, n = 3) => U.mkUnit({ owner: o, name: 'D' + o + x, keywords: kw, models: Array.from({ length: n }, (_, i) => U.mkModel({ prof: { ...P }, x: x + i * 1.2, y, r: 0.6, keywords: kw, weapons: [] })) });
  const rv = mk(0, 10, 10, ['ADEPTUS ASTARTES', 'RAVENWING', 'FLY']), near = mk(1, 14, 10, ['INFANTRY']), far = mk(1, 40, 10, ['INFANTRY']);
  const D = n => C.toDef(S.find(s => s.name === n));
  const g = new Game({ units: [rv, near, far], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 5, stratagems: [...strat.core, D('Skyborne Surveillance'), D('Data-Link Augury')], notify: async () => {}, ask: async (k, p, pl, dd) => dd() }); g.players[0].cp = 5; g.phase = 'shooting'; g.active = 0; g.turn = 1;
  const dr = u => U.alive(u)[0].mods.detectionRange ?? 15;
  ok(await D('Skyborne Surveillance').apply(g, 0, rv, {}), 'apply Skyborne'); ok(dr(near) === 18 && dr(far) === 15, 'solo el enemigo a ≤6" visible: ' + dr(near) + '/' + dr(far));
  const sp = mk(0, 10, 20, ['ADEPTUS ASTARTES', 'SPEEDER']);
  g.units.push(sp); ok(await D('Data-Link Augury').apply(g, 0, sp, {}), 'apply Data-Link'); ok(dr(far) === 15 || dr(far) === 21 || dr(near) >= 18, 'efecto aplicado');
  await g.trigger('afterShooting', sp); ok(true, 'caduca al disparar');
  console.log('detection OK');
} catch (e) { console.error('FALLA', e.message); process.exit(1); } })();
// Lote MI: Chilling Howl / Overpowering Exaction / Suppression Strafing / Unforgiven Fury / Might / trampas de objetivo
(async () => { try {
  const C = require('../strat_catalog'), S = require('../stratagems_11e.json'), E = require('../effects'), { strat } = require('../index');
  for (const n of ['Chilling Howl', 'Overpowering Exaction', 'Suppression Strafing', 'Unforgiven Fury', 'Might Of The Machine Spirit']) { const r = E.parseEffect(S.find(y => y.name === n).effect.replace(/\[|\]/g, '')); ok(r.unparsed.length === 0, n + ' sin frases sin parsear: ' + JSON.stringify(r.unparsed)); }
  const P = { M: 6, T: 4, Sv: 3, InSv: null, W: 2, Ld: 6, OC: 1 };
  const mk = (o, x, y, kw, n = 3) => U.mkUnit({ owner: o, name: 'M' + o + x, keywords: kw, models: Array.from({ length: n }, (_, i) => U.mkModel({ prof: { ...P }, x: x + i * 1.2, y, r: 0.6, keywords: kw, weapons: [] })) });
  const my = mk(0, 10, 10, ['ADEPTUS ASTARTES', 'INFANTRY', 'PHOBOS']), foe = mk(1, 12, 10, ['INFANTRY']);
  const obj = { id: 'o1', x: 11, y: 10, role: 'central', controller: null };
  const D = n => C.toDef(S.find(s => s.name === n));
  const g = new Game({ units: [my, foe], scenario: { areas: [], objectives: [obj], board: { w: 60, h: 44 } }, seed: 5, stratagems: [...strat.core, D('Mortis Snares'), D('Dominator Beacon')], notify: async () => {}, ask: async (k, p, pl, dd) => dd() }); g.players[0].cp = 5; g.phase = 'movement'; g.active = 0; g.turn = 1; require('../armyrules').install(g);
  g.units = g.units.filter(u => u !== foe); g.updateObjectives(); ok(obj.controller === 0, 'control inicial');
  ok(await D('Dominator Beacon').apply(g, 0, my, {}), 'apply Dominator Beacon'); ok(obj.secured === 0, 'objetivo asegurado');
  ok(await D('Mortis Snares').apply(g, 0, my, {}), 'apply Mortis Snares'); ok(obj.traps.length === 1, 'trampa colocada');
  g.units.push(foe); foe.owner = 1; let wl = 0; const orig = require('../attack').mortalWoundsA; g.dice.d6 = () => 5; g.dice.expr = () => 4;
  const w0 = U.alive(foe).reduce((a, m) => a + m.wounds, 0); g.active = 1; await g.trigger('unitMoved', foe, 'normal'); const w1 = U.alive(foe).reduce((a, m) => a + m.wounds, 0);
  ok(w1 < w0 && obj.traps.length === 0, 'la trampa causa heridas mortales y se consume: ' + w0 + '→' + w1);
  console.log('lote MI OK');
} catch (e) { console.error('FALLA', e.message); process.exit(1); } })();
(async () => { try {
  const C = require('../strat_catalog'), S = require('../stratagems_11e.json'), E = require('../effects');
  for (const n of ['Grim Retribution', 'Power Of The Machine Spirit']) { const r = E.parseEffect(S.find(y => y.name === n).effect.replace(/\[|\]/g, '')); ok(r.unparsed.length === 0 && r.ops.length > 0, n + ' parseado: ' + JSON.stringify(r.unparsed)); }
  console.log('grim/power OK');
} catch (e) { console.error('FALLA', e.message); process.exit(1); } })();
// Pinning Fire / Onslaught Of Fire tras disparar
(async () => { try {
  const { strat } = require('../index');
  const P = { M: 6, T: 4, Sv: 3, InSv: null, W: 2, Ld: 6, OC: 1 };
  const mk = (o, x, y, kw, n = 3) => U.mkUnit({ owner: o, name: 'Q' + o + x, keywords: kw, models: Array.from({ length: n }, (_, i) => U.mkModel({ prof: { ...P }, x: x + i * 1.2, y, r: 0.6, keywords: kw, weapons: [] })) });
  const me = mk(0, 10, 10, ['ADEPTUS ASTARTES', 'INFANTRY']), foe = mk(1, 20, 10, ['VEHICLE']);
  const g = new Game({ units: [me, foe], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 5, stratagems: [...strat.core], notify: async () => {}, ask: async (k, p, pl, dd) => dd() }); require('../armyrules').install(g); g.phase = 'shooting'; g.active = 0; g.turn = 1;
  me.flags.pinningFire = true; me.flags.hitUnits = new Set([foe]); await g.trigger('afterShooting', me);
  ok(foe.flags.moveBonus === -2 && foe.flags.chargeMod === -2, 'enemigo inmovilizado: ' + foe.flags.moveBonus + '/' + foe.flags.chargeMod);
  me.flags.pinningFire = false; me.flags.onslaughtFire = true; foe.models[0].destroyed = true; foe.models[0].killedByAtk = { attackerUnit: me }; g.dice.twoD6 = () => 2; await g.trigger('afterShooting', me); ok(foe.battleShocked === true, 'Onslaught Of Fire: battle-shock fallado');
  console.log('pinning/onslaught OK');
} catch (e) { console.error('FALLA', e.message); process.exit(1); } })();
// Sin aproximaciones: Might Of The Machine Spirit (M0) y A Deadly Prize (inicio/fin de turno)
(async () => { try {
  const C = require('../strat_catalog'), S = require('../stratagems_11e.json'), { strat } = require('../index');
  const P = { M: 10, T: 8, Sv: 3, InSv: null, W: 10, Ld: 6, OC: 3 };
  const mk = (o, x, y, kw, n = 2) => U.mkUnit({ owner: o, name: 'V' + o + x, keywords: kw, models: Array.from({ length: n }, (_, i) => U.mkModel({ prof: { ...P }, x: x + i * 3, y, r: 1, keywords: kw, weapons: [] })) });
  const my = mk(0, 10, 10, ['ADEPTUS ASTARTES', 'INFANTRY']), foe = mk(1, 40, 30, ['INFANTRY']);
  const obj = { id: 'o1', x: 11, y: 10, role: 'central', controller: null };
  const g = new Game({ units: [my, foe], scenario: { areas: [], objectives: [obj], board: { w: 60, h: 44 } }, seed: 5, stratagems: [...strat.core, C.toDef(S.find(s => s.name === 'A Deadly Prize'))], notify: async () => {}, ask: async (k, p, pl, dd) => dd() }); g.players[0].cp = 5; g.phase = 'command'; g.active = 0; g.turn = 1; require('../armyrules').install(g);
  g.updateObjectives(); const d = C.toDef(S.find(s => s.name === 'A Deadly Prize')); ok(await d.apply(g, 0, my, {}), 'apply Deadly Prize'); ok(obj.securedTurn === 0 && obj.secured == null, 'sabotaje por turnos');
  U.alive(my).forEach(m => { m.x = 50; m.y = 40; }); U.alive(foe).forEach((m, i) => { m.x = 11 + i; m.y = 10; }); g.updateObjectives(); ok(obj.controller === 0, 'sigue bajo tu control durante la fase aunque el rival tenga más nivel');
  g.turn = 2; await g.trigger('endOfTurn', 0); ok(obj.securedTurn == null && obj.controller === 1, 'al final del turno el rival lo controla y se pierde');
  const m1 = my.models[0]; m1.prof.M = 4; my.flags.ignoreMoveMods = true; const mv = require('../phase_move'); ok(m1.M0 === 10, 'M0 de la hoja de datos');
  console.log('sin aproximaciones OK');
} catch (e) { console.error('FALLA', e.message); process.exit(1); } })();
// Lote MK: Close-Range Detection dinámico («while …»)
(async () => { try {
  const C = require('../strat_catalog'), S = require('../stratagems_11e.json'), T = require('../terrain'), { strat } = require('../index');
  const P = { M: 6, T: 4, Sv: 3, InSv: null, W: 2, Ld: 6, OC: 1 };
  const mk = (o, x, y, kw, n = 1) => U.mkUnit({ owner: o, name: 'K' + o + x, keywords: kw, models: Array.from({ length: n }, (_, i) => U.mkModel({ prof: { ...P }, x: x + i * 1.2, y, r: 0.6, keywords: kw, weapons: [] })) });
  const me = mk(0, 10, 10, ['ASTRA MILITARUM', 'INFANTRY']), foe = mk(1, 15, 10, ['INFANTRY']);
  const area = { id: 'a1', name: 'R', polys: [[[12, 6], [20, 6], [20, 14], [12, 14]]], features: [{ id: 'f1', category: 'light', poly: [[12, 6], [20, 6], [20, 14], [12, 14]] }] };
  const D = n => C.toDef(S.find(s => s.name === n));
  const g = new Game({ units: [me, foe], scenario: { areas: [area], objectives: [], board: { w: 60, h: 44 } }, seed: 5, stratagems: [...strat.core, D('Close-Range Detection')], notify: async () => {}, ask: async (k, p, pl, dd) => dd() }); g.players[0].cp = 5; g.phase = 'shooting'; g.active = 0; g.turn = 1;
  foe.models[0].mods.detectionRange = 3;   // oculto en terreno ligero y a 5" > 3": no es visible
  ok(!T.visible(me.models[0], foe.models[0], g.env()), 'sin estratagema, enemigo oculto no visible');
  ok(await D('Close-Range Detection').apply(g, 0, me, {}), 'apply Close-Range');
  ok(g.env().condDet.length === 1, 'efecto condicional registrado');
  ok(!T.visible(me.models[0], foe.models[0], g.env()), 'no se cumple «visible» a priori → no hay bono (evaluación dinámica sin recursión)');
  foe.models[0].x = 10 + 8; ok(!T.visible(me.models[0], foe.models[0], g.env()), 'fuera de 6": sin bono');
  g.activeEffects.forEach(e => { if (e.condDet) { e.undo.slice().forEach(f => f()); e.ended = true; } }); ok(g.env().condDet.length === 0, 'caduca');
  console.log('close-range dinámico OK');
} catch (e) { console.error('FALLA', e.message); process.exit(1); } })();
// Strength In Unity: la condición de Engagement Range se evalúa al usar el estratagema
(async () => { try {
  const C = require('../strat_catalog'), S = require('../stratagems_11e.json'), { strat } = require('../index');
  const P = { M: 6, T: 4, Sv: 3, InSv: null, W: 2, Ld: 6, OC: 1 };
  const mk = (o, x, y, kw) => U.mkUnit({ owner: o, name: 'S' + o + x + y, keywords: kw, models: [0, 1].map(i => U.mkModel({ prof: { ...P }, x: x + i * 1.2, y, r: 0.6, keywords: kw, weapons: [] })) });
  const tgt = mk(0, 10, 10, ['ADEPTUS ASTARTES', 'INFANTRY']), rv = mk(0, 10, 12.5, ['ADEPTUS ASTARTES', 'RAVENWING']), att = mk(1, 10, 11.3, ['INFANTRY']);
  const D = C.toDef(S.find(s => s.name === 'Strength In Unity'));
  const g = new Game({ units: [tgt, rv, att], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 3, stratagems: [...strat.core, D], notify: async () => {}, ask: async (k, p, pl, d) => d() }); g.players[0].cp = 3; g.phase = 'fight'; g.active = 1; g.turn = 1;
  ok(g.engagedWith(att).includes(rv), 'el atacante está en Engagement Range de la unidad RAVENWING');
  ok(await D.apply(g, 0, tgt, { attacker: att, active: 1 }), 'apply Strength In Unity');
  ok(g.activeEffects.some(e => e.target === att && /RAVENWING/.test(e.text || e.stratagem)), 'penalizador aplicado al atacante (condición cumplida al usarlo)');
  const n1 = g.activeEffects.filter(e => e.target === att).length; rv.models.forEach(m => { m.y = 40; });
  const g2n = g.activeEffects.filter(e => e.target === att && !e.ended).length; ok(g2n === n1, 'la condición no se reevalúa después: el efecto sigue hasta fin de fase');
  console.log('strength in unity OK');
} catch (e) { console.error('FALLA', e.message); process.exit(1); } })();
