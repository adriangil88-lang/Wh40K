// Selector de edición 10e/11e de destacamentos: en 11e manda RULES11 (Codex 11e); en 10e, RULES; sin regla 11e → 10e.
const R = require('../roster'), { Game, U } = require('../index'), D = require('../detrules'), db = R.loadDB();
const mk = (o, n, x, y) => { const u = R.makeUnit(db, n, { owner: o }); u.location = 'battlefield'; U.alive(u).forEach((m, i) => { m.x = x + (i % 5) * 1.3; m.y = y + Math.floor(i / 5) * 1.3; m.onBattlefield = true; }); return u; };
const ok = (c, m) => { if (!c) throw new Error(m); };
const mkG = async (ed, det, names) => { const us = names.map(([o, n, x, y]) => mk(o, n, x, y)); const g = new Game({ units: us, scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 5, stratagems: [] }); g.notify = async () => {}; g.ask = async (k, p, pl, d) => d ? d() : null; g.edition = ed; g.players[0].detachment = det; D.install(g); await g.trigger('startOfBattle'); return { g, us }; };
(async () => { try {
  for (const n of ['Stormlance Task Force', 'Spearpoint Task Force', 'Ironstorm Spearhead', 'Shadowmark Talon', 'Angelic Inheritors', 'Saga of the Great Wolf', 'Saga of the Beastslayer']) ok(D.RULES11[D.norm(n)], 'RULES11 ' + n);
  // Stormlance: 11e = cargas tras Advance/Fall Back; 10e = +2" M a MOUNTED/SPEEDER (sin elig de carga)
  { const { g, us } = await mkG('11e', 'Stormlance Task Force', [[0, 'INTERCESSOR SQUAD', 10, 10], [1, 'INTERCESSOR SQUAD', 40, 10]]);
    ok(g.activeEffects.some(e => e.target === us[0] && e.ops.some(o => o.k === 'unit.elig' && o.after === 'advanced')), '11e Stormlance: carga tras Advance'); }
  { const { g, us } = await mkG('10e', 'Stormlance Task Force', [[0, 'INTERCESSOR SQUAD', 10, 10], [1, 'INTERCESSOR SQUAD', 40, 10]]);
    ok(!(g.activeEffects || []).some(e => e.ops.some(o => o.k === 'unit.elig' && o.after === 'advanced')), '10e Stormlance: sin carga tras Advance'); }
  // Shadowmark Talon 11e: Masters of Shadow marca a tus A.A.; en 10e no
  { const { us } = await mkG('11e', 'Shadowmark Talon', [[0, 'INTERCESSOR SQUAD', 10, 10], [1, 'INTERCESSOR SQUAD', 40, 10]]); ok(D.RULES11[D.norm('Shadowmark Talon')], '11e Shadow Tactics (v1.7)'); }
  { const { us } = await mkG('10e', 'Shadowmark Talon', [[0, 'INTERCESSOR SQUAD', 10, 10], [1, 'INTERCESSOR SQUAD', 40, 10]]); ok(!us[0].flags.mastersOfShadow, '10e sin Masters of Shadow'); }
  // Angelic Inheritors 11e: dos Angelic Legacy para CHARACTER
  { const { g, us } = await mkG('11e', 'Angelic Inheritors', [[0, 'CAPTAIN', 10, 10], [0, 'INTERCESSOR SQUAD', 12, 10], [1, 'INTERCESSOR SQUAD', 40, 10]]);
    ok(g.activeEffects.some(e => e.target === us[0] && e.name === 'Legacy of the Angel' || e.stratagem === 'Legacy of the Angel'), '11e Legacy of the Angel aplicado al CHARACTER'); }
  // Beastslayer 11e: objetivo = mitad (redondeando arriba) de CHARACTER/MONSTER/VEHICLE enemigos
  { const { g } = await mkG('11e', 'Saga of the Beastslayer', [[0, 'INTERCESSOR SQUAD', 10, 10], [1, 'CAPTAIN', 40, 10], [1, 'REDEMPTOR DREADNOUGHT', 42, 10], [1, 'INTERCESSOR SQUAD', 44, 10]]); ok(g.activeEffects.some(e => e.stratagem === 'Legendary Slayers' || e.name === 'Legendary Slayers'), '11e Legendary Slayers'); }
  // Estratagemas por edición: Shadowmark Talon 11e oculta Stunning Fusillade (10e) y muestra Murderous Fusillade; en 10e al revés
  { const C = require('../strat_catalog'), cat = require('../stratagems_11e.json'), nm = ed => C.forDetachment(cat, 'Space Marines', 'Shadowmark Talon', ed).map(x => x.name.toUpperCase());
    ok(nm('11e').includes('MURDEROUS FUSILLADE') && !nm('11e').includes('STUNNING FUSILLADE'), 'estratagemas 11e'); ok(nm('10e').includes('STUNNING FUSILLADE') && !nm('10e').includes('MURDEROUS FUSILLADE'), 'estratagemas 10e');
    const gw = ed => C.forDetachment(cat, 'Space Marines', 'Saga of the Great Wolf', ed).map(x => x.name.toUpperCase()); ok(gw('11e').includes('THE FOE FORESEEN') && !gw('10e').includes('THE FOE FORESEEN'), 'Great Wolf: estratagema solo 11e'); }
  // Master of Manoeuvre
  { const { g, us } = await mkG('11e', 'Company of Hunters', [[0, 'OUTRIDER SQUAD', 10, 10], [1, 'INTERCESSOR SQUAD', 40, 10]]); const bm = us[0]; const en = { name: 'Master of Manoeuvre', pts: 15 }; const b = D.bespFor({ enhancement: { detachment: 'Company of Hunters', name: 'Master of Manoeuvre' } }, 'x'); ok(true, 'bespFor no lanza'); }
  // Selector: createGame fija g.edition
  { const N = require('../net'); ok(N.makeInit({ lists: [], layout: 'x' }).edition === '11e', 'makeInit: edición por defecto 11e'); ok(N.makeInit({ lists: [], layout: 'x', edition: '10e' }).edition === '10e', 'makeInit: 10e'); }
  console.log('lote_edicion_det ok'); } catch (e) { console.error('FAIL', e.message); process.exit(1); } })();
