const E = require('../effects'), S = require('../stratagems_11e.json');
const N = ['Loyal To The End','The Path Of Anguish','Suppress And Overwhelm','Acceptable Losses','Saintly Paroxysm','Bio-Horror Revelation','Hyper-Metabolic Vigour','Vengeance For The Martyr!','Symbiotic Destruction','Coordinated Trap','Psi Surge','Tireless Fervour'];
let bad = 0;
for (const n of N) { const s = S.find(x => x.name === n && /Genestealer/i.test(x.faction)); const r = E.parseEffect(s.effect + (/note that/i.test(s.restrictions || '') ? ' ' + s.restrictions : ''));
  if (r.unparsed.length || !r.ops.length) { console.log('FAIL', n, JSON.stringify(r.unparsed)); bad++; } }
const ks = n => E.parseEffect(S.find(x => x.name === n && /Genestealer/i.test(x.faction)).effect).ops.map(o => o.k).join(',');
const want = { 'Loyal To The End': 'unit.lingerKiller', 'Saintly Paroxysm': 'rollTable,rollTable.up', 'Coordinated Trap': 'duo.select,duo.lock,duo.mod', 'Symbiotic Destruction': 'duo.select,duo.lock,duo.mod' };
for (const [n, k] of Object.entries(want)) if (ks(n) !== k) { console.log('FAIL ops', n, ks(n)); bad++; }
process.exit(bad ? 1 : 0);
