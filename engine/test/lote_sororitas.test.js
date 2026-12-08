const E = require('../effects'), S = require('../stratagems_11e.json'), C = require('../strat_catalog');
const N = ['Light Of The Emperor','Shield Of Faith','Path Of The Righteous','Bastion Of Faith','Blinding Radiance','Righteous Blows','Inspirational Battle Canticles','Harmonised Exorcism','Divine Intervention','Suffering And Sacrifice','Praise The Fallen','Passion Of The Penitent','Lash Of Guilt','Boundless Zeal','Devout Fanaticism'];
let bad = 0;
for (const n of N) { const s = S.find(x => x.name === n && /Sororitas/i.test(x.faction)); const r = E.parseEffect(s.effect + (/note that/i.test(s.restrictions || '') ? ' ' + s.restrictions : ''));
  if (r.unparsed.length || !r.ops.length) { console.log('FAIL', n, JSON.stringify(r.unparsed)); bad++; } }
const w = n => C.toDef(S.find(x => x.name === n && /Sororitas/i.test(x.faction))).windows.join(',');
if (w('Shield Of Faith') !== 'unit.mortalSuffered') { console.log('FAIL win SoF', w('Shield Of Faith')); bad++; }
if (w('Divine Intervention') !== 'model.destroyed') { console.log('FAIL win DI', w('Divine Intervention')); bad++; }
const ops = n => E.parseEffect(S.find(x => x.name === n && /Sororitas/i.test(x.faction)).effect).ops.map(o => o.k).join(',');
if (!/blessed.aura/.test(ops('Light Of The Emperor'))) { console.log('FAIL blessed'); bad++; }
process.exit(bad ? 1 : 0);
