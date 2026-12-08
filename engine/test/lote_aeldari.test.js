// Lote MX: Aeldari — parseo, ventanas y pools de las estratagemas añadidas
const assert = require('assert'); const E = require('../effects'), C = require('../strat_catalog'), S = require('../stratagems_11e.json');
const names = ['Eldritch Suppression', 'Preternatural Precision', 'Seer’s Eye', 'Soul Bridge', 'Warrior Focus', 'Khaine’s Vengeance', 'Withdraw And Reinforce', 'Daring Riders', 'Cost Of Victory', 'Lethal Ruse', 'To Their Final Breath', 'Venomous Wrath', 'Sweeping Ambush', 'Combat Embarkation'];
for (const n of names) { const s = S.find(x => x.name.toLowerCase() === n.toLowerCase()); assert(s, n); const r = E.parseEffect(s.effect + (/note that/i.test(s.restrictions || '') ? ' ' + s.restrictions : '')); assert.strictEqual(r.unparsed.length, 0, n + ' sin parsear: ' + JSON.stringify(r.unparsed)); assert(r.ops.length, n + ' sin ops'); }
const w = n => C.toDef(S.find(x => x.name.toLowerCase() === n.toLowerCase())).windows;
assert.deepStrictEqual(w('Eldritch Suppression'), ['shooting.ownAfterShot']); assert.deepStrictEqual(w('Khaine’s Vengeance'), ['movement.fallBackSelected']); assert.deepStrictEqual(w('Combat Embarkation'), ['charge.targetsSelected']);
const game = { units: [], turn: 1, phase: 'fight', tf: () => ({}), enemies: () => [], engaged: () => false, engagedWith: () => [], canIngress: () => false, scenario: {}, inObjectiveRange: () => true };
for (const n of names) { const d = C.toDef(S.find(x => x.name.toLowerCase() === n.toLowerCase())); d.targets(game, 0, { active: 0, unit: null, targets: [], attacker: null, mover: null }); }
console.log('lote_aeldari OK');
