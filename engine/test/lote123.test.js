const assert=require('assert');const E=require('../effects');
for(const t of ['Each time a model in your unit makes an attack that targets your Oath of Moment target, you can re-roll the Wound roll.','Each time your unit makes an attack that targets the closest eligible enemy unit, re-roll a Hit roll of 1 and re-roll a Wound roll or 1.']){const r=E.parseEffect(t);assert(r.ops.length&&!r.unparsed.length,t+JSON.stringify(r));}
console.log('lote123 ok');
