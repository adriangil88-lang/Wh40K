const assert=require('assert');const s=require('fs').readFileSync(__dirname+'/../ai.js','utf8');
for(const k of ["'fallbackMode'","'passFight'","'blessingsRoll'","'lethalHits'","'removeMarker'"]) assert.ok(s.includes("self.pick("+k),k);
console.log('lote183 ok');
