'use strict';
// Los modelos heredan las palabras clave de su hoja de datos (isMV/isChar): VEHICLE/MONSTER → 3 heridas mortales por tirada de peligro fallida; CHARACTER → grupo de asignación propio.
const assert = require('assert'), R = require('../roster'), U = require('../unit'), db = R.loadDB();
const v = R.makeUnit(db, 'MORKANAUT', { owner: 0 }); assert(v.models.every(U.isMV), 'Morkanaut debe ser VEHICLE');
const b = R.makeUnit(db, 'BOYZ', { owner: 0 }); assert(!b.models.some(U.isMV) && !b.models.some(U.isChar));
const names = Array.isArray(db) ? db.map(x => x.name) : Object.keys(db.units || db); let n = 0;
for (const nm of names) { let u; try { u = R.makeUnit(db, nm, { owner: 0 }); } catch (e) { continue; } if (u.keywords.includes('CHARACTER') && u.models.length === 1) { n++; assert(U.isChar(u.models[0]), nm + ' debe ser CHARACTER'); } }
assert(n > 50); console.log('lote_model_kw OK', n);
