// Estratagemas: Kill Shot / Pick Them Off / Righteous Vengeance se parsean a efectos
const assert=require('assert'),E=require('../effects'),fs=require('fs');
const all=JSON.parse(fs.readFileSync(__dirname+'/../stratagems_11e.json','utf8'));
for(const n of ['Kill Shot','Pick Them Off','Righteous Vengeance','Warding Salvoes','Hyperferocity','Close-Quarters Barrage','Unmatched Fortitude','Lancebreaker','Flawless Construction','Unyielding Forms','Forewarned','Outcast Ambush']){const s=all.find(x=>x.name===n);assert(s,n+' existe');
  const r=E.parseEffect(s.effect);const ops=r&&(r.ops||r);assert(ops&&ops.length,n+' se parsea ('+JSON.stringify(r)+')');}
console.log('stratA ok');
{const E2=require('../effects');const r=E2.parseEffect('Select one enemy unit within 18" of and visible to your model. That enemy unit must take a Battle-shock test, subtracting 1 from that test.');assert(r.ops.length>=2&&!(r.unparsed||[]).length,'Presentiment Of Dread parseable: '+JSON.stringify(r));console.log('presentiment ok');}
