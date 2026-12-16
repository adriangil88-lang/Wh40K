const assert = require('assert'); const M = require('../muster'); const v = (d, n) => M.validateBoardingPatrol(d, n.map(x => typeof x === 'string' ? { name: x } : x));
assert(v('Starfire Cadre', ['Cadre Fireblade', 'Ethereal', 'Pathfinder Team', 'Strike Team', 'Kroot Carnivores', 'Crisis Sunforge Battlesuits']).ok);
assert(!v('Starfire Cadre', ['Cadre Fireblade', 'Ethereal', 'Darkstrider']).ok, '3 del primer grupo');
assert(!v('Starfire Cadre', ['Ethereal', 'Ethereal']).ok, 'duplicado');
assert(!v('Starfire Cadre', ['Strike Team', 'Strike Team', 'Strike Team', 'Strike Team']).ok);
assert(!v('Starfire Cadre', ['Crisis Fireknife Battlesuits', 'Crisis Sunforge Battlesuits']).ok, 'solo un Crisis');
assert(!v('Starfire Cadre', ['Kroot Carnivores', 'Kroot Carnivores']).ok);
assert(!v('Starfire Cadre', ['Intercessor Squad']).ok);
assert(!v('Starfire Cadre', [{ name: 'Breacher Team', models: 5 }]).ok, 'tamaño');
assert(v('Kroot Raiding Party', ['Kroot Flesh Shaper', 'Kroot War Shaper', 'Kroot Carnivores', 'Kroot Farstalkers', 'Kroot Hounds', 'Krootox Riders']).ok);
assert(!v('Kroot Raiding Party', ['Kroot Farstalkers']).ok, 'sin Carnivores');
assert(!v('Kroot Raiding Party', ['Kroot Carnivores', 'Kroot Farstalkers', 'Kroot Farstalkers']).ok);
assert(v('Otro', ['X']).ok); console.log('boarding muster ok');
{ // Boarding Patrol genérico de los 57 destacamentos Boarding Actions
  const w = (dn, l) => M.validateBoardingPatrol(dn, l.map(x => typeof x === 'string' ? { name: x } : x));
  assert(w('Penitents and Pilgrims', ['Ministorum Priest', 'Repentia Squad', 'Arco-Flagellants']).ok);
  assert(!w('Penitents and Pilgrims', ['Ministorum Priest', 'Ministorum Priest', 'Ministorum Priest']).ok, 'máx. 2 sacerdotes');
  assert(!w('Penitents and Pilgrims', [{ name: 'Repentia Squad', models: 7 }]).ok, 'tamaño 5 o 10');
  assert(!w('Penitents and Pilgrims', ['Battle Sisters Squad']).ok, 'unidad no permitida');
  assert(!w('Chosen Cabal', ['Tzaangors']).ok, 'tope combinado con *');
  assert(w('Chosen Cabal', ['Rubric Marines', 'Tzaangors']).ok);
  console.log('boarding muster genérico ok'); }
