const assert=require('assert');const s=require('fs').readFileSync(__dirname+'/../ai.js','utf8');
for(const k of ["'setUpEdge'","'stratTarget:'"]) assert.ok(s.includes('this.pick('+k)||s.includes('self.pick('+k),k);
assert.ok(!/const o = pl\.options\[0\]; return self\.pick\('strat:'/.test(s));
console.log('lote182 ok');
