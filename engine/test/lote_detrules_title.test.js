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
  // viñetas separadas y título en la misma línea
  for (const n of ['Green Tide', 'Blitz Brigade', 'Vengeful Hosts', 'Bastions of Tyranny']) { const r = D.RULES[D.norm(n)]; ok(r && r.parsed.length >= 1 && !r.pending.filter(s => !/^\[?FAQ|^Q:|^A:|^Show/.test(s) && !/can:$/.test(s)).length, 'regla instalada: ' + n); }
  ok(D.RULES[D.norm('Green Tide')].parsed.length === 2 && D.RULES[D.norm('Blitz Brigade')].parsed.length === 2, 'las dos viñetas de Green Tide / Blitz Brigade');
  // Bastions of Tyranny: +1 a impactar contra unidades en battle-shock
  { const kt = mk(0, 'INTERCESSOR SQUAD', 10, 10), en = mk(1, 'INTERCESSOR SQUAD', 30, 10); kt.keywords = [...(kt.keywords || []), 'KNIGHT TYRANT']; U.alive(kt).forEach(m => { m.keywords = [...(m.keywords || []), 'KNIGHT TYRANT']; });
    const g = new Game({ units: [kt, en], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 3, stratagems: [] }); g.notify = async () => {}; g.players[0].detachment = 'Bastions of Tyranny'; D.install(g); await g.trigger('startOfBattle');
    const a = { S: 4, AP: 0, D: 1, skill: 3 }, b = { S: 4, AP: 0, D: 1, skill: 3 }; en.battleShocked = true; E.modifyAttack(g, kt, en, { name: 'x', abilities: [] }, a, false, kt.models[0]); en.battleShocked = false; E.modifyAttack(g, kt, en, { name: 'x', abilities: [] }, b, false, kt.models[0]);
    ok(a.hitMod === 1 && !b.hitMod, '+1 a impactar solo contra battle-shocked: ' + a.hitMod + '/' + b.hitMod); }
  for (const n of ['Frenzied Host', 'Renegade Raiders', 'Warptide', 'Gravis Linebreaker Force', 'Cavalcade of Chaos']) ok(D.RULES[D.norm(n)].parsed.length >= 1, 'regla instalada: ' + n);
  { const D2 = D; const r = D2.RULES[D2.norm('Tacticus Firestorm Force')]; ok(r.parsed.length === 1 && r.parsed[0].ops[0].flag === 'rapidFireMaxRange', 'Tacticus Firestorm Force instalada'); }
  { const r = D.RULES[D.norm('Ironstorm Spearhead')]; ok(r && typeof r.install === 'function', 'Ironstorm Spearhead instalada'); }
  { const r = D.RULES[D.norm('Elegant Brutes')]; ok(r && typeof r.install === 'function' && !r.pending.length, 'Elegant Brutes instalada'); }
  { const r = D.RULES[D.norm('Sacred Champions')]; ok(r.parsed.some(x => x.ops.some(o => o.stat === 'bs')) && !r.pending.length, 'Sacred Champions instalada'); }
  for (const n of ['Servants of Change', 'Phobos Shock Force']) { const r = D.RULES[D.norm(n)]; ok(typeof r.install === 'function' && !r.pending.filter(x => !/^\[?FAQ|^Q:|^A:|^Show/.test(x)).length, n + ' instalada'); }
  ok(D.RULES[D.norm('Délve Assault Shift')].parsed.length === 2 && !D.RULES[D.norm('Délve Assault Shift')].pending.length, 'Délve Assault Shift: Deep Strike y BATTLELINE');
  for (const n of ['Army of Faith', 'Freeblade Company']) { const r = D.RULES[D.norm(n)]; ok(typeof r.install === 'function' && !r.pending.filter(x => !/^\[?FAQ|^Q:|^A:|^Show/.test(x)).length, n + ' instalada'); }
  { const r = D.RULES[D.norm('Kroot Hunting Pack')]; ok(r.parsed.length === 3 && !r.pending.length, 'Kroot Hunting Pack: invulnerables y BATTLELINE'); ok(r.parsed.some(x => x.ops.some(o => o.k === 'unit.inv' && o.ranged && o.x === 5)) && r.parsed.some(x => x.ops.some(o => o.k === 'unit.inv' && !o.ranged && o.x === 6)), 'Kroot: 6+ general (melee) y 5+ a distancia'); }
  { const r = D.RULES[D.norm('Sekhetar Cohort')]; ok(typeof r.install === 'function' && !r.pending.filter(x => !/^\[?FAQ|^Q:|^A:|^Show/.test(x)).length, 'Sekhetar Cohort instalada'); }
  for (const n of ['Champions of Fenris', 'Hunting Warpack']) { const r = D.RULES[D.norm(n)]; ok(typeof r.install === 'function' && !r.pending.filter(x => !/^\[?FAQ|^Q:|^A:|^Show/.test(x)).length, n + ' instalada'); }
  { const r = D.RULES[D.norm('Wrathful Procession')]; ok(r.parsed.some(x => x.ops.some(o => o.k === 'unit.inv' && o.ranged && o.x === 5)), 'Wrathful Procession: CHAPLAIN 5+ InSv a distancia'); ok(D.RULES[D.norm('Darkflight Pursuit')].parsed.length >= 1 && !D.RULES[D.norm('Darkflight Pursuit')].pending.filter(x => !/Restrictions:|^\[?FAQ|^Q:|^A:|^Show/.test(x)).length, 'restricción de composición reconocida'); }
  { const r = D.RULES[D.norm('Murdertalon Raiders')]; ok(r.parsed.length >= 2 && !r.pending.filter(x => !/:$|^\[?FAQ|^Q:|^A:|^Show/.test(x)).length, 'Murdertalon Raiders instalada'); }
  for (const n of ['Marshals Household', 'Encarmine Speartip', 'Shadowmark Talon']) { const r = D.RULES[D.norm(n)]; ok(typeof r.install === 'function' && !r.pending.filter(x => !/:$|Restrictions|^\[?FAQ|^Q:|^A:|^Show|can include/.test(x)).length, n + ' instalada: ' + JSON.stringify(r.pending)); }
  for (const n of ['Subversion Assets', 'Chorus of Condemnation', 'Gauntlet Task Force']) { const r = D.RULES[D.norm(n)]; ok(typeof r.install === 'function' && !r.pending.filter(x => !/^\[?FAQ|^Q:|^A:|^Show/.test(x)).length, n + ' instalada: ' + JSON.stringify(r.pending)); }
  for (const n of ['Rapid Evisceration', 'Bringers of Flame', 'Lords of Dread']) { const r = D.RULES[D.norm(n)]; ok((r.parsed.length || typeof r.install === 'function') && !r.pending.filter(x => !/:$|^\[?FAQ|^Q:|^A:|^Show|^Errata/.test(x)).length, n + ' instalada: ' + JSON.stringify(r.pending)); }
  for (const n of ['Vessels of Wrath', 'Cabal of Chaos', 'Spearhead-At-Arms']) { const r = D.RULES[D.norm(n)]; ok((r.parsed.length || typeof r.install === 'function') && !r.pending.filter(x => !/:$|^\[?FAQ|^Q:|^A:|^Show|^Errata/.test(x) && !/bondsman|honoured/i.test(x)).length, n + ' instalada: ' + JSON.stringify(r.pending)); }
  for (const n of ['Dark Age Arsenal', 'Veterans of the Fang']) { const r = D.RULES[D.norm(n)]; ok(typeof r.install === 'function' && !r.pending.filter(x => !/:$|Restrictions|can include|^\[?FAQ|^Q:|^A:|^Show|^Errata|split a friendly/i.test(x)).length, n + ' instalada: ' + JSON.stringify(r.pending)); }
  for (const n of ['Rage-cursed Onslaught', 'Cult of the Arkifane', 'Peerless Bladesmen']) { const r = D.RULES[D.norm(n)]; ok(typeof r.install === 'function' && !r.pending.filter(x => !/:$|Restrictions|can include|^\[?FAQ|^Q:|^A:|^Show|^Errata/i.test(x)).length, n + ' instalada: ' + JSON.stringify(r.pending)); }
  { const r = D.RULES[D.norm('Fist of the God-Emperor')]; ok(typeof r.install === 'function' && !r.pending.filter(x => !/:$|Restrictions|can include|^\[?FAQ|^Q:|^A:|^Show|^Errata/i.test(x)).length, 'Fist of the God-Emperor instalada: ' + JSON.stringify(r.pending)); }
  for (const n of ['Black Spear Task Force', 'Wrath of the Doomed', 'Brazen Engines']) { const r = D.RULES[D.norm(n)]; ok(typeof r.install === 'function' && !r.pending.filter(x => !/:$|Restrictions|can include|cannot include|^\[?FAQ|^Q:|^A:|^Show|^Errata|^This means|^With the exception/i.test(x)).length, n + ' instalada: ' + JSON.stringify(r.pending)); }
  for (const n of ['Spearpoint Task Force', 'Forgefathers Seekers']) { const r = D.RULES[D.norm(n)]; ok(typeof r.install === 'function' && !r.pending.filter(x => !/:$|Restrictions|can include|cannot include|^\[?FAQ|^Q:|^A:|^Show|^Errata/i.test(x)).length, n + ' instalada: ' + JSON.stringify(r.pending)); }
  for (const n of ['Dread Talons', 'Nightmare Hunt']) { const r = D.RULES[D.norm(n)]; ok(typeof r.install === 'function' && !r.pending.filter(x => !/:$|Restrictions|can include|cannot include|^\[?FAQ|^Q:|^A:|^Show|^Errata/i.test(x)).length, n + ' instalada: ' + JSON.stringify(r.pending)); }
  for (const n of ['Gravis Linebreaker Force', 'Angelic Inheritors', 'Bridgehead Strike']) { const r = D.RULES[D.norm(n)]; ok(!r.pending.filter(x => !/:$|Restrictions|can include|cannot include/i.test(x)).length, n + ' sin pendientes: ' + JSON.stringify(r.pending)); }
  { const r = D.RULES[D.norm('Saga of the Beastslayer')]; ok(!r.pending.length, 'Saga sin pendientes: ' + JSON.stringify(r.pending)); }
  { const r = D.RULES[D.norm('Iconoclast Fiefdom')]; ok(!r.pending.length, 'Iconoclast sin pendientes: ' + JSON.stringify(r.pending)); }
  { const r = D.RULES[D.norm('Black Spear Task Force')]; ok(!r.pending.length, 'Black Spear sin pendientes: ' + JSON.stringify(r.pending)); }
  { const r = D.RULES[D.norm('Warpmeld Pact')]; ok(typeof r.install === 'function' && !r.pending.length, 'Warpmeld instalada'); }
  { const r = D.RULES[D.norm('Medusas Wrath')]; ok(!r.pending.length, 'Medusas sin pendientes: ' + JSON.stringify(r.pending)); }
  { const r = D.RULES[D.norm('Legacy of Grace')]; ok(!r.pending.filter(x => !/:$/.test(x)).length, 'Legacy of Grace sin pendientes: ' + JSON.stringify(r.pending)); }
  for (const n of ['Hammer of Avernii', 'Emperors Shield']) { const r = D.RULES[D.norm(n)]; ok(typeof r.install === 'function' && !r.pending.length, n + ' sin pendientes: ' + JSON.stringify(r.pending)); }
  { const r = D.RULES[D.norm('Interrogation Conclave')]; ok(!r.pending.filter(x => !/:$/.test(x)).length, 'Interrogation sin pendientes: ' + JSON.stringify(r.pending)); }
  { const r = D.RULES[D.norm('Fires of Purgation')]; ok(!r.pending.filter(x => !/:$/.test(x)).length, 'Fires of Purgation sin pendientes: ' + JSON.stringify(r.pending)); }
  { const r = D.RULES[D.norm('Talons of the Norn Queen')]; ok(!r.pending.filter(x => !/:$/.test(x)).length, 'Talons sin pendientes: ' + JSON.stringify(r.pending)); }
  { for (const n of ['Warpforged Cabal', 'Changehost of Deceit', 'Soulforged Warpack', 'Chaos Cult', 'Infernal Lance', 'Butchers of Khorne', 'Khorne Daemonkin', 'Cult of Blood', 'Bringers of Flame', 'Champions of Faith', 'Penitent Host', 'Carnival of Excess', 'Coterie of the Conceited', 'Houndpack Lance', 'Court of the Phoenician', 'Slaanesh’s Chosen']) { const r = D.RULES[D.norm(n)]; ok(!r.pending.filter(x => !/:$/.test(x)).length, n + ' sin pendientes: ' + JSON.stringify(r.pending)); } }
  console.log('detrules_title ok');
} catch (e) { console.error(e); process.exit(1); } })();
