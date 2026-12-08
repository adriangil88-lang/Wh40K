const assert = require('assert'); const { Game, U } = require('../index'); const R = require('../roster'); const D = require('../detrules');
(async () => {
  const db = R.loadDB();
  const mk = (det) => { const a = R.makeUnit(db, 'INTERCESSOR SQUAD', { owner: 0, count: 5 }); a.location = 'battlefield'; const e = R.makeUnit(db, 'INTERCESSOR SQUAD', { owner: 1, count: 5 }); e.location = 'battlefield';
    const g = new Game({ units: [a, e], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 3, stratagems: [] }); g.players[0].detachment = det; g.askFn = async (k, p, pl, d) => d(); const notes = []; const n0 = g.notify.bind(g); g.notify = async (m, p) => { notes.push(m); return n0(m, p); };
    D.install(g, 0); return { g, a, e, notes }; };
  { // Godhammer: +1 Hit solo si desembarcó; battle-shock al declarar carga
    const { g, a, e, notes } = mk('Godhammer Assault Force'); await g.trigger('startOfBattle');
    assert((g.activeEffects || []).some(x => x.stratagem === 'Shock and Awe' && x.target === a), 'efecto +1 Hit instalado');
    g.tf(a).disembarked = 'normal'; g.battleShockCalls = 0; await g.trigger('chargeTargetsSelected', a, [e], 0);
    assert(notes.some(m => /Shock and Awe/.test(m) && /battle-shock/.test(m)), 'test de battle-shock anunciado');
    notes.length = 0; const a2 = a; g.tf(a2).disembarked = null; await g.trigger('chargeTargetsSelected', a2, [e], 0); assert(!notes.some(m => /Shock and Awe/.test(m)), 'sin desembarco no hay test'); }
  { // Liberator Assault Group: +2 S / +1 A solo si cargó
    const { g, a, notes } = mk('Liberator Assault Group'); await g.trigger('startOfBattle');
    await g.trigger('unitSelectedToFight', a, 0); assert(!notes.some(m => /Red Thirst/.test(m)), 'sin carga no se activa');
    g.tf(a).charged = true; await g.trigger('unitSelectedToFight', a, 0);
    assert(notes.some(m => /Red Thirst/.test(m)), 'tras cargar se anuncia'); assert((g.activeEffects || []).some(x => x.stratagem === 'The Red Thirst' && x.target === a && x.ops.some(o => o.k === 'wep.A' && o.n === 1) && x.ops.some(o => o.k === 'atk.mod' && o.n === 2))); }
  { // Company of Hunters: ASSAULT + elig tras fall back; BATTLELINE a Outrider Squad
    const { g, a } = mk('Company of Hunters'); await g.trigger('startOfBattle');
    const ef = (g.activeEffects || []).filter(x => x.stratagem === 'Masters of Manoeuvre' && x.target === a);
    assert(ef.some(x => x.ops.some(o => o.k === 'atk.abil' && o.abil === 'ASSAULT')) && ef.some(x => x.ops.some(o => o.k === 'unit.elig' && o.do === 'shoot' && o.after === 'fellback')), 'ASSAULT + disparar tras fall back');
    assert(!ef.some(x => x.ops.some(o => o.k === 'unit.elig' && o.do === 'declare a charge')), 'no MOUNTED: sin carga tras fall back'); }
  console.log('godhammer+redthirst+hunters OK');
})().catch(e => { console.error(e); process.exit(1); });
