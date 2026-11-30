const assert = require('assert'); const S = require('../strat');
const mk = (name, text) => ({ id: 'u1', name: 'X', keywords: [], models: [], sheet: { rules: { abilities: [{ name, text }] } } });
(async () => {
  const mkg = () => ({ players: [{ cp: 3 }, { cp: 3 }], stratUse: [], turn: 1, phase: 'fight', round: 1, notify: async () => {}, ask: async (k, p, pl, d) => d(), _abilUsed: new Set(), units: [], unitDist: () => 99 });
  let g = mkg(); const hi = { name: 'Heroic Intervention', cp: 2, apply: async () => true };
  await S.use(g, 0, hi, mk('Pouncing Leap', 'You can target this unit with the Heroic Intervention stratagem, regardless of any other uses of that stratagem this phase. If you do: That use is -1 CP. That use does not prevent any uses of that stratagem on other units this phase.'), {}); assert.strictEqual(g.players[0].cp, 2, 'Pouncing Leap: -1PC una sola vez');
  g = mkg(); await S.use(g, 0, { name: 'Rapid Ingress', cp: 1, apply: async () => true }, mk('Swooping Dive', 'Once per battle, you can target this unit with the Rapid Ingress Stratagem for 0CP, and can do so even if you have already targeted a different unit with that Stratagem this phase.'), {}); assert.strictEqual(g.players[0].cp, 3, 'Swooping Dive 0PC');
  g = mkg(); await S.use(g, 0, { name: 'Crushing Impact', cp: 1, apply: async () => true }, mk('Shock Charge', 'You can target this model with the Crushing Impact Stratagem for 0CP, and can do so even if you have already targeted a different unit with that Stratagem this phase.'), {}); assert.strictEqual(g.players[0].cp, 3, 'Shock Charge 0PC');
  console.log('lote117 ok');
})().catch(e => { console.error(e.stack); process.exit(1); });
