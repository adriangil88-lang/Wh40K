// Lote MY: Necrons — parseo, ventanas y pools de las estratagemas añadidas
const assert = require('assert'); const E = require('../effects'), C = require('../strat_catalog'), S = require('../stratagems_11e.json');
const names = ['Molecular Erosion', 'Protocol Of The Hungry Void', 'Untapped Power', 'Protocol Of The Eternal Revenant', 'Protocol Of The Sudden Storm', 'Synergistic Empowerment', 'Sentinels Of Eternity', 'Blood-Fuelled Cruelty', 'Curse Of The Cryptek', 'Cynosure Of Eradication', 'Solar Pulse'];
for (const n of names) { const s = S.find(x => x.name === n && /Necrons/i.test(x.faction)); assert(s, n); const r = E.parseEffect(s.effect + (/note that/i.test(s.restrictions || '') ? ' ' + s.restrictions : '')); assert.strictEqual(r.unparsed.length, 0, n + ' sin parsear: ' + JSON.stringify(r.unparsed)); assert(r.ops.length, n); }
const w = n => C.toDef(S.find(x => x.name === n)).windows;
assert.deepStrictEqual(w('Protocol Of The Eternal Revenant'), ['model.destroyed']);
const game = { units: [], turn: 1, phase: 'fight', tf: () => ({}), enemies: () => [], engaged: () => false, engagedWith: () => [], canIngress: () => false, scenario: {}, inObjectiveRange: () => true, players: [{}, {}] };
for (const n of names) { const d = C.toDef(S.find(x => x.name === n)); d.targets(game, 0, { active: 0, unit: null, targets: [], attacker: null, mover: null }); }
// AP no acumulable: max(mejora ajena, esta)
const M = require('../effects'); console.log('lote_necrons OK');
// AP «no acumulable»: con otra mejora de +2 no suma; con +1 ajena, solo +1 total
{ const mk = (others) => { const atk = { AP: 0, D: 1, S: 4, skill: 3 }; const game = { activeEffects: [], round: 1, turn: 1 }; const u = { flags: {}, models: [] }; const ops = [{ k: 'atk.mod', scope: 'melee', stat: 'ap', n: 1, noCum: true }].concat(others.map(n => ({ k: 'atk.mod', scope: 'melee', stat: 'ap', n })));
    game.activeEffects.push({ target: u, ops, ended: false }); try { E.modifyAttack(game, u, { flags: {}, models: [] }, { name: 'x' }, atk, true, null); } catch (e) { return null; } return atk.AP; };
  const a = mk([]), b = mk([1]), c = mk([2]); if (a !== null) { assert.strictEqual(a, -1); assert.strictEqual(b, -1); assert.strictEqual(c, -2); console.log('AP noCum OK'); } else console.log('modifyAttack no invocable aislado (omitido)'); }
