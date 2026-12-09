// Escenografía de campaña: init.scenery => sin áreas de terreno de reglas (aún sin huellas) y makeInit la conserva.
const assert = require('assert'); const N = require('../net.js');
const i = N.makeInit({ lists: [[], []], layout: 'p26_C', seed: 1, first: 0, maxRounds: 5, scenery: 'imperial_factory' });
assert.strictEqual(i.scenery, 'imperial_factory');
assert.strictEqual(N.makeInit({ lists: [[], []], layout: 'p26_C', seed: 1, first: 0, maxRounds: 5 }).scenery, null);
const src = require('fs').readFileSync(__dirname + '/../net.js', 'utf8'); assert(/sc\.noAreas = true/.test(src));
assert(/noAreas/.test(require('fs').readFileSync(__dirname + '/../layouts.js', 'utf8')));
console.log('scenery_init OK');
// createGame con escenografía de campaña: sin áreas; sin ella: terreno LCT exacto
const W = require('../index'), R = require('../roster'), db = R.loadDB(), D = require('../../app/www/data/board_layouts.json');
const mk = sc => N.createGame(N.makeInit({ lists: [[{ name: 'Battle Sisters Squad', count: 10 }], [{ name: 'Intercessor Squad', count: 10 }]], layout: 'p26_C', seed: 3, first: 0, maxRounds: 1, scenery: sc }), { W, db, D, ask: null, notify: null });
assert.strictEqual(mk('hive_walls').scenario.areas.length, 0); assert(mk(null).scenario.areas.length > 0);
console.log('scenery createGame OK');
