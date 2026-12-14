'use strict';
// Errata de datos v1.7 (9-dic-2026): perfiles de armas, Strategic Commander y Blast numerado.
const assert = require('assert'); const db = require('../units_db.json');
const get = (n, s) => db.find(u => u.name === n && (!s || u.slug === s));
const w = (u, n) => [...u.ranged, ...u.melee].find(x => x.name === n);
const wk = get('WRAITHKNIGHT', 'aeldari'); const hw = w(wk, 'Heavy wraithcannon');
assert.strictEqual(String(hw.A), '2'); assert.strictEqual(String(hw.D), 'D6+4');
const cx = get('CARNIFEXES', 'tyranids'); assert.strictEqual(w(cx, 'Carnifex scything talons').WS, '3+');
assert(w(cx, 'Stranglethorn cannon').abilities.includes('BLAST 2'));
assert(db.filter(u => JSON.stringify((u.rules || {}).faction || []).includes('Strategic Commander')).length >= 100);
console.log('lote_errata_v17 ok');
