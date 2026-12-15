// Censo: instala las habilidades de cada unidad 11e en una partida mínima y lista las que el motor omite (unitAbilReport.skipped).
const R = require('../engine/roster'), { Game } = require('../engine/index'); const db = R.loadDB();
const A = Object.values(db).filter(u => !u.not11e && u.points > 0); const by = new Map(); let inst = 0, sk = 0;
(async () => { for (const d of A) { try {
  const u = R.makeUnit(db, d.name, { owner: 0, count: 1 }); u.location = 'battlefield';
  const g = new Game({ units: [u], scenario: { areas: [], objectives: [], board: { w: 60, h: 44 } }, seed: 1, stratagems: [] });
  require('../engine/unitabil').install(g); await g.trigger('startOfBattle'); const r = g.unitAbilReport || { installed: [], skipped: [] };
  inst += r.installed.length; for (const [un, an, why] of r.skipped) { sk++; const k = an + '|' + why; const e = by.get(k) || { n: 0, units: new Set() }; e.n++; e.units.add(un); by.set(k, e); }
} catch (e) { } }
  const rows = [...by].sort((a, b) => b[1].n - a[1].n); console.log('instaladas', inst, 'omitidas', sk, 'distintas', rows.length);
  for (const [k, e] of rows.slice(0, +process.argv[2] || 60)) console.log(String(e.n).padStart(4), k, '←', [...e.units].slice(0, 3).join(', '));
})();
