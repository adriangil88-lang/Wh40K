// Pruebas de humo: los destacamentos bespoke se instalan y reaccionan a sus eventos sin lanzar errores
const assert = require('assert'); const { Game } = require('../index'); const R = require('../roster');
const mk = (units, det) => { const g = new Game({ units, scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 4, stratagems: [] }); g.players[0].detachment = det; g.notify = async () => {}; g.askFn = async (k, p, pl, d) => d(); require('../detrules').install(g); return g; };
(async () => {
  const db = R.loadDB(); const u = (n, o, c = 5) => { const x = R.makeUnit(db, n, { owner: o, count: c }); x.location = 'battlefield'; return x; };
  // Alien Hunters: Furor activa en DEATHWATCH
  { const dw = u('INTERCESSOR SQUAD', 0); dw.keywords = dw.keywords || []; dw.models.forEach(m => (m.keywords ||= []).push('DEATHWATCH'));
    const g = mk([dw, u('INTERCESSOR SQUAD', 1)], 'Alien Hunters'); await g.trigger('startOfCommand', 0); assert((g.activeEffects || []).some(e => e.stratagem === 'Furor Tactics'), 'Furor Tactics activa'); }
  // Shield Host / Haloscreed / Synaptic / Devoted / Echojump: instalan y reaccionan sin errores
  for (const [det, evs] of [['Shield Host', [['startOfRound', 1]]], ['Haloscreed Battle Clade', [['startOfCommand', 0]]], ['Synaptic Nexus', [['startOfRound', 1], ['startOfMovement', 0], ['endOfRound', 1]]], ['Devoted of Ynnead', [['startOfShooting'], ['startOfFight']]], ['Immaterial Interdiction', []]]) {
    const g = mk([u('INTERCESSOR SQUAD', 0), u('INTERCESSOR SQUAD', 1)], det); g.round = 1; for (const [e, a] of evs) await g.trigger(e, a); }
  console.log('detsmoke OK');
})().catch(e => { console.error(e); process.exit(1); });
