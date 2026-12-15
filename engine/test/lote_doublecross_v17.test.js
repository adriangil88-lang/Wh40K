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
  // Shambling Wall v1.7: se destruyen POXWALKERS = D por herida hasta agotar la unidad; el resto de heridas sigue contra el objetivo
  { const T = require('../terrain'), orig = T.visible; T.visible = () => true;
    const pox = U.mkUnit({ owner: 1, models: [1, 2, 3, 4, 5].map(() => U.mkModel({ prof: { ...P }, keywords: [] })) });
    const tgt2 = U.mkUnit({ owner: 1, models: [U.mkModel({ prof: { ...P } }), U.mkModel({ prof: { ...P } }), U.mkModel({ prof: { ...P } })] }); tgt2.flags = tgt2.flags || {}; tgt2.flags.shamblingWall = { unit: pox };
    const att2 = U.mkUnit({ owner: 0, models: [U.mkModel({ prof: { ...P }, keywords: [] })] });
    const c2 = { dice: new Dice(), game: { env: () => ({}), notify: async () => {}, ask: async (k, p, pl, d) => d() }, ask: async (k, p, pl, d) => d(), notify: async () => {} };
    c2.dice.force(6, 6, 6, 6, 6, 6, 1);
    await A.resolveAttackDice(c2, [1, 2, 3].map(() => ({ skill: 3, S: 4, AP: 0, D: 3, attackerUnit: att2, attackerOwner: 0, attModel: att2.models[0] })), tgt2);
    T.visible = orig;
    assert.strictEqual(U.alive(pox).length, 0, 'Shambling Wall: 3+3 ≥ 5 Poxwalkers destruidos');
    assert.strictEqual(U.alive(tgt2).length, 2, 'Shambling Wall: la tercera herida sigue contra el objetivo'); }
  console.log('doublecross v1.7 ok');
})().catch(e => { console.error(e.stack); process.exit(1); });
// Grot Shields v1.7
(async () => {
  const A = require('../attack'), U = require('../unit'), { Dice } = require('../dice'), assert = require('assert');
  const P = { M: 6, T: 4, Sv: 3, InSv: 0, W: 1, Ld: 6, OC: 1 };
  const gr = U.mkUnit({ owner: 1, models: [1, 2].map(() => U.mkModel({ prof: { ...P }, keywords: [] })) });
  const tgt = U.mkUnit({ owner: 1, models: [1, 2, 3, 4].map(() => U.mkModel({ prof: { ...P } })) });
  const att = U.mkUnit({ owner: 0, models: [U.mkModel({ prof: { ...P }, keywords: [] })] });
  const game = { hitShields: [{ name: 'Grot Shields', owner: 1, shield: gr, attacker: att, targets: [tgt], ended: false }], engagedWith: () => [], notify: async () => {}, ask: async (k, p, pl, d) => d() };
  const c = { dice: new Dice(), game, ask: async (k, p, pl, d) => d(), notify: async () => {} };
  c.dice.force(6, 6, 6, 6, 6, 6, 6, 1, 1, 1);   // 4 impactos, 4 heridas...
  await A.resolveAttackDice(c, [1, 2, 3, 4].map(() => ({ skill: 3, S: 4, AP: 0, D: 1, attackerUnit: att, attackerOwner: 0, attModel: att.models[0] })), tgt);
  assert.strictEqual(U.alive(gr).length, 0, 'Grot Shields: 2 impactos destruyen a los 2 Gretchin (1 MW cada uno)');
  console.log('grot shields v1.7 ok');
})().catch(e => { console.error(e.stack); process.exit(1); });
