const assert = require('assert'); const { Game, U } = require('../index'); const R = require('../roster');
(async () => {
  const db = R.loadDB();
  const mk = (o, n, c, x, y) => { const u = R.makeUnit(db, n, { owner: o, count: c }); u.location = 'battlefield'; U.alive(u).forEach((m, i) => { m.x = x + (i % 5) * 1.3; m.y = y + Math.floor(i / 5) * 1.3; }); return u; };
  const setup = () => { const a = mk(0, 'INTERCESSOR SQUAD', 5, 10, 20), en = mk(1, 'INTERCESSOR SQUAD', 5, 24, 20);
    const g = new Game({ units: [a, en], scenario: { areas: [], objectives: [{ x: 10, y: 40, r: 3, id: 'o1' }], board: { w: 60, h: 44 } }, seed: 4, stratagems: [] }); g.notify = async () => {}; return { g, a, en }; };
  // 1) un surge que se aleja del surge target (aunque pueda acercarse) NO es válido
  { const { g, a } = setup(); const msgs = []; g.notify = async m => { msgs.push(m); };
    g.askFn = async (k, p, pl, d) => k === 'moveUnit' ? { models: U.alive(a).map(m => ({ id: m.id, path: [[m.x, m.y + 4]] })) } : d();
    const ok = await g.surgeMove(a, 0, 4); assert(!ok, 'surge que no se acerca al surge target debe rechazarse'); assert(msgs.some(m => /surge target|lo más cerca/i.test(m)), 'mensaje de la regla'); }
  // 2) un surge directo hacia el target es válido
  { const { g, a } = setup(); const x0 = U.alive(a)[0].x;
    g.askFn = async (k, p, pl, d) => k === 'moveUnit' ? { models: U.alive(a).map(m => ({ id: m.id, path: [[m.x + 4, m.y]] })) } : d();
    const ok = await g.surgeMove(a, 0, 4); assert(ok, 'surge directo válido'); assert(Math.abs(U.alive(a)[0].x - x0 - 4) < 1e-6, 'se movió 4"'); }
  // 3) Fist of the God-Emperor: objetivo más cercano en lugar de unidad (flag surgeObjective)
  { const { g, a } = setup(); a.flags.surgeObjective = true; let asked = 0;
    g.askFn = async (k, p, pl, d) => { if (k === 'useUnitAbility') { asked++; return true; } return k === 'moveUnit' ? { models: U.alive(a).map(m => ({ id: m.id, path: [[m.x, m.y + 4]] })) } : d(); };
    const ok = await g.surgeMove(a, 0, 4); assert(asked === 1 && ok, 'surge hacia el objetivo (y+4)'); }
  console.log('surge_target ok');
})().catch(e => { console.error(e); process.exit(1); });
