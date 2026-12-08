// Reglas de destacamento: el título (párrafo propio) ya no impide reconocer la primera frase; nuevos patrones literales (Wahapedia 11e)
const R = require('../roster'), { Game, U } = require('../index'), E = require('../effects'), D = require('../detrules'), db = R.loadDB();
const mk = (o, n, x, y) => { const u = R.makeUnit(db, n, { owner: o }); u.location = 'battlefield'; U.alive(u).forEach((m, i) => { m.x = x + (i % 5) * 1.3; m.y = y + Math.floor(i / 5) * 1.3; m.onBattlefield = true; }); return u; };
const ok = (c, m) => { if (!c) throw new Error(m); };
(async () => { try {
  for (const n of ['Tacticus Attack Force', 'Terminator Storm Force', 'Ironclad Champions', 'Lords of the Warp', 'Gravis Siege Force', 'Fellhammer Siege-host', 'Mercurial Host']) { const r = D.RULES[D.norm(n)]; ok(r && r.parsed.length === 1 && !r.pending.filter(s => !/^\[?FAQ|^Q:|^A:|^Show/.test(s)).length, 'regla instalada: ' + n); }
  // Terminator Storm Force: +1 a la carga a ADEPTUS ASTARTES TERMINATOR
  { const te = mk(0, 'TERMINATOR SQUAD', 10, 10), en = mk(1, 'INTERCESSOR SQUAD', 30, 10); ok(U.unitKeywords(te).has('TERMINATOR'), 'keyword TERMINATOR');
    const g = new Game({ units: [te, en], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 3, stratagems: [] }); g.notify = async () => {}; g.players[0].detachment = 'Terminator Storm Force'; D.install(g); await g.trigger('startOfBattle');
    ok(g.activeEffects.some(e => e.target === te && e.ops.some(o => o.k === 'unit.chargeMod' && o.n === 1)), '+1 a las cargas aplicado'); ok(!g.activeEffects.some(e => e.target === en), 'no al rival'); }
  // Fellhammer Siege-host: −1 a herir a ataques a distancia con S>T contra HERETIC ASTARTES (no DAMNED)
  { const cs = mk(1, 'LEGIONARIES', 10, 10), at = mk(0, 'INTERCESSOR SQUAD', 30, 10);
    const g = new Game({ units: [at, cs], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 3, stratagems: [] }); g.notify = async () => {}; g.players[1].detachment = 'Fellhammer Siege-host'; D.install(g); await g.trigger('startOfBattle');
    const T = cs.models[0].prof.T; const a = { S: T + 2, AP: 0, D: 1, skill: 3 }, b = { S: T, AP: 0, D: 1, skill: 3 };
    E.modifyAttack(g, at, cs, { name: 'x', abilities: [] }, a, false, at.models[0]); E.modifyAttack(g, at, cs, { name: 'x', abilities: [] }, b, false, at.models[0]);
    ok(a.woundMod === -1 && !b.woundMod, 'Iron Fortitude: −1 a herir solo si S>T (a=' + a.woundMod + ', b=' + b.woundMod + ')');
    const am = { S: T + 2, AP: 0, D: 1, skill: 3 }; E.modifyAttack(g, at, cs, { name: 'x', abilities: [] }, am, true, at.models[0]); ok(!am.woundMod, 'solo ataques a distancia'); }
  console.log('detrules_title ok');
} catch (e) { console.error(e); process.exit(1); } })();
