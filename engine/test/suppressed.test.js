const assert = require('assert');
const ua = require('../unitabil');
const t = ["In your Shooting phase, after this unit has shot, select one enemy unit hit by one or more of those attacks. Until the start of your next turn, that enemy unit is suppressed. While a unit is suppressed, each time a model in that unit makes an attack, subtract 1 from the Hit roll.",
"In your Shooting phase, after this model has shot, select one enemy unit (excluding Monster and Vehicle units) hit by one or more of those attacks made with this model's Griffon heavy mortar. Unit the start of your next turn, that enemy unit is suppressed. While a unit is suppressed, each time a model in that unit makes an attack, subtract 1 from the Hit roll.",
"In your Shooting phase, when this unit has shot, select one enemy unit hit by this model’s Twin Macro-accelerator Cannon weapon. That enemy unit is suppressed until the start of your next turn:\nWhile a unit is suppressed, that unit’s attacks have -1 to hit rolls."];
const src = require('fs').readFileSync(require.resolve('../unitabil'), 'utf8');
const re = [...src.matchAll(/SUP_HEAD \+ /g)].length; assert.strictEqual(re, 2);
const N = ua.norm; const m = require('module');
// reconstruir regex de TIMED a través del módulo (no exportado): probar con la fuente evaluada
const ctx = {}; const sup = src.slice(src.indexOf('const SUP_HEAD'), src.indexOf('const SUP_HEAD') + 220).split('\n')[0];
eval(sup.replace('const ', 'var '));
const rs = [...src.matchAll(/\[new RegExp\((SUP_HEAD \+ .*?), 'i'\), 'afterShooting'/g)].map(x => eval(x[1]).replace ? new RegExp(eval(x[1]), 'i') : null);
for (const s of t) assert(rs.some(r => r.test(s.replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim())), s.slice(0, 50));
console.log('suppressed ok');
