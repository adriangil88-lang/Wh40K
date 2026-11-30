const assert=require('assert');const E=require('../effects');
const p=t=>E.parseEffect(t);
for(const t of ['Each time the bearer makes a ranged attack, you can ignore any or all modifiers to the Hit roll.','Each time a ranged attack targets your unit, models in it have the Benefit of Cover against that attack.','Your unit\'s ranged attacks have: [Ignores Cover].','If your unit is riled up, [Sustained Hits 1].']){const r=p(t);assert(r.ops.length&&!r.unparsed.length,t+' '+JSON.stringify(r));}
console.log('lote99 ok');
