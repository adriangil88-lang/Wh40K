// Regresión: primarias con «OR» puntúan la MEJOR alternativa cumplida; fin de fase de mando de la 5ª ronda puntúa una sola vez.
const path = require('path'), assert = require('assert');
const W = require('../index'), NET = require('../net'), R = require('../roster'), D = require('../../app/www/data/board_layouts.json');
const db = R.loadDB(); const L = Object.keys(D)[0];
const mk = async name => { const lst = [{ name: 'INTERCESSOR SQUAD', count: 5 }]; const g = NET.createGame(NET.makeInit({ lists: [lst, lst], layout: L, seed: 1, first: 0, maxRounds: 5, dets: [[], []], edition: '11e', primary: name }), { W, db, D, ask: null, notify: async () => {} }); return g; };
(async () => {
  let g = await mk('CONSECRATE'); assert.strictEqual(g.mission.primary, 'CONSECRATE');
  g.units.forEach(u => { u.location = 'reserves'; });
  g.scenario.objectives.forEach((o, i) => { o.states = { consecrated: i < 3 ? 0 : undefined }; o.controller = null; });
  g.round = 2; g.turn = 3; await g.trigger('missionEndOfTurn', 0);
  assert.strictEqual(g.mission.vp[0], 6, 'tres consagrados: 6 PV (mejor de 3 / 6)');
  g = await mk('GATHER INTEL'); g.units.forEach(u => { u.location = 'reserves'; });
  const o = g.scenario.objectives.find(x => x.role !== 'home0' && x.role !== 'home1'); o.controller = 0; g.round = 5; g.turn = 9; await g.trigger('missionEndOfTurn', 0);
  assert.strictEqual(g.mission.vp[0], 4, 'ronda 5: 4 PV una sola vez');
  console.log('primary or ok');
})();
