const assert=require('assert');const R=require('../roster');const db=R.loadDB();
const n=(name)=>R.makeUnit(db,name,{owner:0}).models.length;
assert.strictEqual(n('SAINT CELESTINE'),3);assert.strictEqual(n('BATTLE SISTERS SQUAD'),10);assert.strictEqual(n('INTERCESSOR SQUAD'),5);assert.strictEqual(n('BIG MEK'),1);
assert.strictEqual(R.makeUnit(db,'INTERCESSOR SQUAD',{owner:0,count:10}).models.length,10);
console.log('lote162 ok');
