const assert=require('assert');const src=require('fs').readFileSync(__dirname+'/../ai.js','utf8');
for(const k of ["'unitToMove'","'unitToDeploy'","'unitToShoot'","'shootType'","'chargeTarget'","'unitToFight'","'meleeTarget'"]) assert.ok(src.includes('self.pick('+k),k);
assert.ok(!/case 'selectUnitToMove': return pl\.units\[0\]/.test(src));
console.log('lote180 ok');
