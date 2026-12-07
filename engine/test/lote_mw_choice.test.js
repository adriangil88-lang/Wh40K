const assert = require('assert'); const A = require('../attack'); const U = require('../unit');
const mkm = (name, W, wounds = W) => ({ name, prof: { W }, wounds, destroyed: false, mods: {}, unit: null, keywords: [] });
(async () => {
  const mkU = ms => { const u = { owner: 1, flags: {}, models: ms, name: 'U', location: 'battlefield' }; ms.forEach(m => m.unit = u); return u; };
  // equivalentes: no se pregunta
  { const u = mkU([mkm('a', 2), mkm('a', 2)]); let asked = 0; const ctx = { dice: { d6: () => 6 }, ask: async () => { asked++; return null; }, game: null };
    await A.mortalWoundsA(ctx, u, 1); assert.strictEqual(asked, 0); }
  // no equivalentes: pregunta al dueño y respeta la elección
  { const x = mkm('a', 2), y = mkm('b', 3); const u = mkU([x, y]); let asked = 0, pl;
    const ctx = { dice: { d6: () => 1 }, ask: async (k, p, payload) => { asked++; pl = [k, p, payload.options.length]; return y; }, game: null };
    await A.mortalWoundsA(ctx, u, 1); assert.strictEqual(asked, 1); assert.deepStrictEqual(pl, ['selectMwModel', 1, 2]); assert.strictEqual(y.wounds, 2); assert.strictEqual(x.wounds, 2); }
  // tras herir a 'y', debe seguir con el modelo herido (regla: primero modelos ya heridos)
  { const x = mkm('a', 2), y = mkm('b', 3, 2); const u = mkU([x, y]); let asked = 0;
    const ctx = { dice: { d6: () => 1 }, ask: async () => { asked++; return x; }, game: null };
    await A.mortalWoundsA(ctx, u, 1); assert.strictEqual(asked, 0); assert.strictEqual(y.wounds, 1); }
  console.log('mw_choice ok');
})().catch(e => { console.error(e); process.exit(1); });
