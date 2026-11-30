const assert=require('assert');const M=require('../muster');const db=require('../units_db.json');
const un=db.find(x=>(x.faction_keywords||[]).includes('Unaligned Forces'));assert.ok(un);
const v=(pts,size,wl)=>M.validateArmy([{name:un.name,points:pts,warlord:wl}],size,db,{faction:'ADEPTUS ASTARTES'}).errors;
assert.ok(v(300,'INCURSION').some(x=>/Unaligned Forces: máximo 250/.test(x)));
assert.ok(!v(200,'INCURSION').some(x=>/Unaligned Forces: máximo/.test(x)));
assert.ok(v(100,'STRIKE FORCE',true).some(x=>/WARLORD/.test(x)));
assert.ok(!v(900,'ONSLAUGHT').some(x=>/Unaligned Forces: máximo/.test(x)));
console.log('lote179 ok');
