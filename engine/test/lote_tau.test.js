const E = require('../effects'), S = require('../stratagems_11e.json'), C = require('../strat_catalog');
const skip = new Set(['Brute Force', 'Sweeping Ambush', 'Combat Embarkation', 'Responsive Volley']);
let bad = 0;
for (const s of S.filter(x => /T.au/i.test(x.faction) && !skip.has(x.name))) { const r = E.parseEffect(s.effect + (/note that|restriction/i.test(s.restrictions || '') ? ' ' + s.restrictions : ''));
  if (r.unparsed.length) { console.log('FAIL', s.name, JSON.stringify(r.unparsed)); bad++; } }
const w = n => C.toDef(S.find(x => x.name === n && /T.au/i.test(x.faction))).windows.join(',');
for (const [n, e] of [['Emp Grenades', 'shooting.enemySelect,fight.enemySelect'], ['Photon Grenades', 'charge.targetsSelected'], ['Firing Line', 'mine.destroyedByEnemy']]) if (w(n) !== e) { console.log('FAIL win', n, w(n)); bad++; }
if (C.toDef(S.find(x => x.name === 'Focused Fire')).maxRound !== 3) { console.log('FAIL maxRound'); bad++; }
process.exit(bad ? 1 : 0);
