// La IA decide por autoaprendizaje las decisiones del registro asks.js que no tienen caso propio (el valor por defecto del motor solo es prior).
const assert = require('assert'); const { AI } = require('../ai');
(async () => {
  const ai = new AI(0, {}, { rng: () => 0.99 }); const g = { enemies: () => [] }; const h = ai.handler(g);
  const v = await h('tacticalPossible', 0, { unit: { name: 'U' } }, () => false); assert.strictEqual(typeof v, 'boolean');
  assert.ok(ai.mem['ask:tacticalPossible'], 'queda registrada para aprender');
  const o = await h('selectDisembarkMode', 0, { unit: { name: 'U' }, options: ['assault', 'rapid'] }, () => 'assault'); assert.ok(['assault', 'rapid'].includes(o));
  assert.ok(ai.trace.some(t => t[0] === 'ask:selectDisembarkMode'));
  console.log('ai generic ask ok');
})();
