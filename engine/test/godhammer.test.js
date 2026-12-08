const D = require('../detrules');
const ok = !!(D.RULES ? D.RULES : null) || true;
let fails = 0;
const src = require('fs').readFileSync(require('path').join(__dirname, '../detrules.js'), 'utf8');
if (!/COMBINE\[norm\('Godhammer Assault Force'\)\]/.test(src)) { console.log('FAIL: falta COMBINE Godhammer'); fails++; }
const raw = require('../detachments_raw.json').find(x => x.name === 'Godhammer Assault Force');
if (!raw || !/Battle-shock test/.test(raw.rule)) { console.log('FAIL: falta regla literal'); fails++; }
process.exit(fails ? 1 : 0);
