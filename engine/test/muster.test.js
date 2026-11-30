const assert=require('assert');const M=require('../muster');
const db=[{name:'A',points:100,keywords:[]},{name:'B',points:100,keywords:['BATTLELINE']}];
let r=M.validate([{name:'A'},{name:'A'},{name:'A'}],'INCURSION',db);assert(!r.ok&&/límite es 2/.test(r.errors[0]));
r=M.validate([{name:'B'},{name:'B'},{name:'B'},{name:'B'}],'INCURSION',db);assert(r.ok,'Battleline duplica el límite');
r=M.validate(Array(11).fill({name:'A'}).map((x,i)=>({name:'A'+i,points:100})),'INCURSION',db);assert(!r.ok&&/1100/.test(r.errors[0]));
assert.strictEqual(M.BATTLE_SIZES['STRIKE FORCE'].enhancements,4);console.log('muster OK');
