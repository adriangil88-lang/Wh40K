const assert=require('assert');const E=require('../effects');
const t={models:[],owner:1},o={models:[],owner:1};const g={oathTarget:{0:t}};
assert(E.condOk(g,{oath:true},t,null,null,{owner:0,models:[]}));
assert(!E.condOk(g,{oath:true},o,null,null,{owner:0,models:[]}));
assert(!E.condOk(g,{oath:true},t,null,null,{owner:1,models:[]}));
console.log('lote124 ok');
