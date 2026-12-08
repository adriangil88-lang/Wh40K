const E = require('../effects');
const must = ['When doing so, your unit must end that move as close as possible to the closest objective marker.',
 'Until the end of the phase, your unit has the [STEALTH] ability and each time a ranged attack targets your unit, models in your unit have the [Benefit of Cover] against that attack.',
 'Until the end of the phase, each time your unit [piles in] or [consolidates], each model in that unit can move up to 6" instead of up to 3".',
 'Your unit is not [eligible to declare a charge] until the end of the turn.',
 'Your units each make an [Ingress move].'];
let bad = 0;
for (const t of must) { const r = E.parseEffect(t); if (r.unparsed.length || !r.ops.length) { console.log('FAIL', t, JSON.stringify(r)); bad++; } }
const n = E.parseEffect('Your unit can make a [Normal move].').ops[0]; if (n.dist !== 'M') { console.log('FAIL normal dist', n.dist); bad++; }
process.exit(bad ? 1 : 0);
