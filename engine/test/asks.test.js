const assert=require('assert'); const A=require('../asks');
const d=A.describe('selectBeacon',{options:[{name:'Intercessors'},{name:'Hellblasters'}]});
assert.strictEqual(d.options.length,2); assert.strictEqual(d.options[1].label,'Hellblasters'); assert.strictEqual(A.describe('whenDrawnDiscard',{}).type,'yesno');
assert.strictEqual(A.describe('inventada'),null); console.log('asks OK');
