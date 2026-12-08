// Lote MQ: World Eaters (Skulls, Brazen Idol, Fury Unleashed, Summoned By Slaughter, Daemonic Fury, Worthy Skull, Burning Blood, Daemontide)
const assert = require('assert'); const S = require('../stratagems_11e.json'), C = require('../strat_catalog'), E = require('../effects');
const N = ['Skulls For The Skull Throne!', 'Brazen Idol', 'Fury Unleashed', 'Summoned By Slaughter', 'Daemonic Fury', 'A Worthy Skull', 'Blessing Of Burning Blood', 'Daemontide', 'Unrelenting Advance'];
for (const n of N) { const s = S.find(x => x.name === n); assert(s, n); const r = E.parseEffect(s.effect + (s.restrictions && /note that/i.test(s.restrictions) ? ' ' + s.restrictions : '')); assert.deepStrictEqual(r.unparsed, [], n + ' sin parsear: ' + r.unparsed); assert(r.ops.length, n); const d = C.toDef(s); assert(d.windows && d.windows.length, n + ' sin ventana'); }
assert.strictEqual(C.toDef(S.find(x => x.name === 'Fury Unleashed')).mutex, 'UNRELENTING ADVANCE');
assert.strictEqual(C.toDef(S.find(x => x.name === 'Summoned By Slaughter')).windows[0], 'model.destroyed');
console.log('lote_worldeaters OK');
