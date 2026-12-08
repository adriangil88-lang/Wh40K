// Lote MS: Astra Militarum (estratagemas sin aproximaciones)
const assert = require('assert'); const S = require('../stratagems_11e.json'), C = require('../strat_catalog'), E = require('../effects');
const N = ['Vox-Relay', 'Firing Hot', 'Sump-Smog Screen', 'Over The Top', 'Courageous Diversion', 'Imposing Arrival', 'Stalwart Protector', 'Minefield', 'Final Hour', 'Order The Advance', 'No Retreat!', 'Fields Of Fire', 'Engine Of Wrath', 'Flexible Command', 'Coordinated Action', 'Combined Fire'];
for (const n of N) { const s = S.find(x => x.name === n && /Astra Militarum/i.test(x.faction || '')); assert(s, n);
  const r = E.parseEffect(s.effect + (s.restrictions && /note that/i.test(s.restrictions) ? ' ' + s.restrictions : '')); assert.deepStrictEqual(r.unparsed, [], n + ' sin parsear: ' + r.unparsed); assert(r.ops.length, n + ' sin ops'); const d = C.toDef(s); assert(d.windows && d.windows.length, n + ' sin ventana'); }
const w = n => C.toDef(S.find(x => x.name === n && /Astra Militarum/i.test(x.faction || ''))).windows;
assert.deepStrictEqual(w('Combined Fire'), ['shooting.ownAfterShot']);
// Courageous Diversion: FNP 6+ y -1 al impacto si es el objetivo elegible más cercano
const cd = E.parseEffect(S.find(x => x.name === 'Courageous Diversion').effect).ops; assert(cd.some(o => o.k === 'unit.fnp' && o.x === 6) && cd.some(o => o.k === 'def.mod' && o.closestElig && o.n === -1));
// Firing Hot: solo las armas Hot-shot citadas, a ≤12"
const fh = E.parseEffect(S.find(x => x.name === 'Firing Hot').effect).ops; const fn = fh[0].cond.fn; const G = require('../geom');
const att = {}, mod = { x: 0, y: 0, r: 0.5 }, near = { models: [{ x: 8, y: 0, r: 0.5, destroyed: false, wounds: 1 }] }, far = { models: [{ x: 20, y: 0, r: 0.5, destroyed: false, wounds: 1 }] };
const U = require('../unit'); const alive = U.alive; 
try { assert(fn({}, att, mod, near, { name: 'Hot-shot lasgun' }) && !fn({}, att, mod, far, { name: 'Hot-shot lasgun' }) && !fn({}, att, mod, near, { name: 'Plasma gun' })); } catch (e) { throw e; }
console.log('lote_am OK');
