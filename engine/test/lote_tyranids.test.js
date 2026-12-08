// Lote MR: Tyranids (todas las estratagemas parseadas sin aproximaciones)
const assert = require('assert'); const S = require('../stratagems_11e.json'), C = require('../strat_catalog'), E = require('../effects');
const N = ['Swarming Assault', 'Preservation Imperative', 'Secure Biomass', 'Synaptic Goading', 'Override Instincts', 'Synaptic Channelling', 'Seeded Broods', 'Unseen Lurkers', 'Invisible Hunter', 'Savage Roar', 'Surprise Assault', 'Irresistible Will', 'Predatory Imperative', 'Imperative Dominance', 'Overrun', 'Untrammelled Ferocity'];
for (const n of N) { const s = S.find(x => x.name === n && /Tyranid|Invasion|Synaptic|Vanguard|Crusher|Unending|Assimilation|Subterranean/i.test((x.faction || '') + (x.detachment || ''))); assert(s, n);
  const r = E.parseEffect(s.effect + (s.restrictions && /note that/i.test(s.restrictions) ? ' ' + s.restrictions : '')); assert.deepStrictEqual(r.unparsed, [], n + ' sin parsear: ' + r.unparsed); assert(r.ops.length, n + ' sin ops'); const d = C.toDef(s); assert(d.windows && d.windows.length, n + ' sin ventana'); }
const w = n => C.toDef(S.find(x => x.name === n)).windows;
assert.deepStrictEqual(w('Synaptic Goading'), ['surge.before']); assert.deepStrictEqual(w('Overrun'), ['fight.consolidateSelected']);
assert(w('Surprise Assault').includes('fight.ownTargetsSelected'));
console.log('lote_tyranids OK');
