// Adeptus Titanicus (Faction Pack 1.0): datasheets y Striding Colossus
const R = require('../roster'), { Game, U } = require('../index'), db = R.loadDB();
const ok = (c, m) => { if (!c) throw new Error(m); };
(async () => { try {
  const exp = { 'WARHOUND TITAN': [40, 2], 'REAVER TITAN': [60, 3], 'WARBRINGER NEMESIS TITAN': [80, 3], 'WARLORD TITAN': [100, 4] };
  for (const [n, [w, m]] of Object.entries(exp)) { const u = R.makeUnit(db, n, { owner: 0 }); ok(u.models.length === 1 && u.models[0].wounds === w, n + ' heridas'); ok(u.sheet.stridingMult === m, n + ' multiplicador'); ok(u.sheet.rules.abilities.some(a => a.name === 'Striding Colossus'), n + ' Striding Colossus'); }
  const t = R.makeUnit(db, 'WARLORD TITAN', { owner: 0 }); t.location = 'battlefield'; U.alive(t).forEach(m => { m.x = 10; m.y = 10; m.onBattlefield = true; });
  const g = new Game({ units: [t], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 3, stratagems: [] }); g.notify = async () => {}; g.ask = async (k, p, pl, f) => f();
  require('../unitabil').install(g); g.players[0].cp = 10; const S = require('./../strat');
  const def = { name: 'TEST STRAT', cp: 1, type: 'Battle Tactic', when: 'Fight phase.', target: 'One unit', effect: 'Until the end of the phase, your unit has +1 to Hit rolls.', restrictions: null };
  try { await S.use(g, 0, def, t, null, {}); } catch (e) { /* el efecto concreto no importa */ }
  ok(g.players[0].cp === 6, 'Warlord Titan: 1 PC cuesta 4 (quedan ' + g.players[0].cp + ')');
  console.log('lote_titanicus OK');
} catch (e) { console.error('FALLA', e.message); process.exit(1); } })();
// habilidades de datasheet
(async () => { try {
  const mk = (o, n, x) => { const u = R.makeUnit(db, n, { owner: o }); u.location = 'battlefield'; U.alive(u).forEach((m, i) => { m.x = x + i * 1.3; m.y = 10; m.onBattlefield = true; }); return u; };
  const wl = mk(0, 'WARLORD TITAN', 10), wh = mk(0, 'WARHOUND TITAN', 20), nem = mk(0, 'WARBRINGER NEMESIS TITAN', 30), en = mk(1, 'INTERCESSOR SQUAD', 40);
  const g = new Game({ units: [wl, wh, nem, en], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 3, stratagems: [] }); g.notify = async () => {}; g.ask = async (k, p, pl, f) => f();
  require('../unitabil').install(g);
  ok(wl.flags.stratCostMult === 4 && nem.flags.stratCostMult === 3 && wh.flags.stratCostMult === 2, 'Striding Colossus ×4/×3/×2');
  ok(wh.flags.noAdvRoll && wh.flags.advBonus === 8, 'Flank Speed');
  g.dice.twoD6 = () => 2; wl.flags.hitUnits = new Set([en]); await g.trigger('afterShooting', wl);
  ok(en.battleShocked, 'Wrath of the Omnissiah: Battle-shock fallado');
  nem.flags.hitUnits = new Set([en]); const n0 = (g.activeEffects || []).length; await g.trigger('afterShooting', nem);
  ok((g.activeEffects || []).length > n0, 'Titanic Fire Support crea el efecto');
  console.log('lote_titanicus habilidades OK');
} catch (e) { console.error('FALLA', e.message); process.exit(1); } })();
// muster: Titanic Support y Towering Example
(async () => { try {
  const M = require('../muster'); const inf = { name: 'INTERCESSOR SQUAD' }, tit = { name: 'WARLORD TITAN' };
  let r = M.validateArmy([inf, tit], 'ONSLAUGHT', db, { faction: 'ADEPTUS ASTARTES' }); ok(!r.errors.some(e => /Titanic Support/.test(e)), 'Titanic Support válido con ejército IMPERIUM: ' + r.errors.join('|'));
  r = M.validateArmy([inf, tit, { name: 'WARHOUND TITAN' }], 'ONSLAUGHT', db, { faction: 'ADEPTUS ASTARTES' }); ok(r.errors.some(e => /solo puedes incluir 1/.test(e)), 'más de 1 Titán');
  r = M.validateRoster([{ name: 'WARLORD TITAN', warlord: true }], 'ONSLAUGHT', db, { faction: 'ADEPTUS TITANICUS' }); ok(!r.errors.some(e => /CHARACTER/.test(e)), 'Towering Example: Warlord sin CHARACTER');
  console.log('lote_titanicus muster OK');
} catch (e) { console.error('FALLA', e.message); process.exit(1); } })();
// Titanicus Traitoris
(async () => { try {
  const M = require('../muster'); const ch = { name: 'KNIGHT DESPOILER' }, tt = { name: 'WARLORD TITAN (TITANICUS TRAITORIS)' }, inf = { name: 'INTERCESSOR SQUAD' };
  let r = M.validateArmy([ch, tt], 'ONSLAUGHT', db, { faction: 'CHAOS KNIGHTS' }); ok(!r.errors.some(e => /Titanic Support/.test(e)), 'Traitoris con ejército CHAOS: ' + r.errors.join('|'));
  r = M.validateArmy([inf, tt], 'ONSLAUGHT', db, { faction: 'ADEPTUS ASTARTES' }); ok(r.errors.some(e => /Titanic Support.*CHAOS/.test(e)), 'Traitoris exige CHAOS');
  const u = R.makeUnit(db, 'WARBRINGER NEMESIS TITAN (TITANICUS TRAITORIS)', { owner: 0 }); u.location = 'battlefield'; U.alive(u).forEach(m => { m.x = 5; m.y = 5; m.onBattlefield = true; });
  const g = new Game({ units: [u], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 3, stratagems: [] }); require('../unitabil').install(g); ok(u.flags.stratCostMult === 3, 'Striding Colossus en variante Traitoris');
  console.log('titanicus traitoris OK');
} catch (e) { console.error('FALLA', e.message); process.exit(1); } })();
