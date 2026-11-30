const assert=require('assert');const E=require('../effects');
let r=E.parseEffect('If your unit is Righteous, until the end of the phase, improve the Armour Penetration characteristic of melee weapons equipped by models in your unit by 1 as well.');
assert(!r.unparsed.length&&r.ops[0].needState==='righteous');
const g={activeEffects:[]},u={flags:{}};assert(!E.hasState(g,u,'righteous'));u.flags.righteous=true;assert(E.hasState(g,u,'righteous'));
const eff={target:u,ops:r.ops.map(o=>({...o})),undo:[]};E.applyOps(g,eff);assert(eff.ops.length===1);
const eff2={target:{flags:{}},ops:r.ops.map(o=>({...o})),undo:[]};E.applyOps(g,eff2);assert(eff2.ops.length===0,'sin estado, no se aplica');
console.log('armyrules OK');
