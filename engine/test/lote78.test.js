const assert=require('assert'); const M=require('../muster'); const R=require('../roster');
const db=R.loadDB(); const unit=[{name:'INTERCESSOR SQUAD'}];
for(const F of ['LEGIONS OF EXCESS','BLOOD LEGIONS','PLAGUE LEGIONS','SCINTILLATING LEGIONS']){ const r=M.validateArmy(unit,'STRIKE FORCE',db,{faction:F}); assert((Array.isArray(r)?r:r.errors||[]).some(e=>/No puedes seleccionar/.test(e)),F); }
console.log('lote78 OK');
