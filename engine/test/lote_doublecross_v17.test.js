// Double-cross v1.7 (9-dic-2026): el oponente termina la secuencia de ataque de heridas y la unidad DRUKHARI sufre MW = D hasta destruirse; el resto se resuelve contra el objetivo
const assert = require('assert'), A = require('../attack'), U = require('../unit'), { Dice } = require('../dice');
const P = { M: 6, T: 4, Sv: 3, InSv: 0, W: 1, Ld: 6, OC: 1 };
(async () => {
  const dk = U.mkUnit({ owner: 1, models: [U.mkModel({ prof: { ...P, W: 5 }, keywords: [] })] });
  const tgt = U.mkUnit({ owner: 1, models: [U.mkModel({ prof: { ...P } }), U.mkModel({ prof: { ...P } }), U.mkModel({ prof: { ...P } })] });
  const att = U.mkUnit({ owner: 0, models: [U.mkModel({ prof: { ...P }, keywords: [] })] });
  const game = { saveShields: [{ name: 'Double-cross', owner: 1, target: tgt, drukhari: dk, ended: false }], engagedWith: u => u === att ? [dk] : [], notify: async () => {}, ask: async (k, p, pl, d) => d(), tables: false };
  const c = { dice: new Dice(), game, ask: async (k, p, pl, def) => def(), notify: async () => {} };
  c.dice.force(6, 6, 6, 6, 6, 6, 1);
  const r = await A.resolveAttackDice(c, [1, 2, 3].map(() => ({ skill: 3, S: 4, AP: 0, D: 3, attackerUnit: att, attackerOwner: 0, attModel: att.models[0] })), tgt);
  assert.strictEqual(U.alive(dk).length, 0, 'la unidad DRUKHARI se destruye al absorber 2 heridas (3+3 MW ≥ 5 W)');
  assert.strictEqual(U.alive(tgt).length, 2, 'la tercera herida sigue contra el objetivo (daño sobrante perdido)');
  console.log('doublecross v1.7 ok');
})().catch(e => { console.error(e.stack); process.exit(1); });
