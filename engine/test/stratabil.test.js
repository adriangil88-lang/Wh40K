const assert = require('assert'); const S = require('../strat');
const mk = (name, text) => ({ id: 'u1', name: 'X', sheet: { rules: { abilities: [{ name, text }] } } });
(async () => {
  const notes = []; const game = { players: [{ cp: 3 }, { cp: 3 }], stratUse: [], turn: 1, phase: 'fight', round: 1, notify: async m => notes.push(m), ask: async (k, p, pl, d) => d(), _abilUsed: new Set() };
  const def = { name: 'Heroic Intervention', cp: 2, apply: async () => true };
  const hi = mk('Reckless Abandon', 'You can target this unit with the Heroic Intervention stratagem, regardless of any other uses of that stratagem this phase. If you do: That use is -1 CP. That use does not prevent any uses of that stratagem on other units this phase.');
  await S.use(game, 0, def, hi, {}); assert.strictEqual(game.players[0].cp, 2);
  const sm = mk('Strategic Mastery', 'Once per battle round, one unit from your army with this ability can use it when it is targeted with a Stratagem. If it does, reduce the CP cost of that usage of that Stratagem by 1CP.');
  await S.use(game, 1, { name: 'Fire Overwatch', cp: 1, apply: async () => true }, sm, {}); assert.strictEqual(game.players[1].cp, 3);
  await S.use(game, 1, { name: 'Other', cp: 2, apply: async () => true }, sm, {}); assert.strictEqual(game.players[1].cp, 1);   // segunda vez en la ronda: sin rebaja
  console.log('stratabil ok');
})();
