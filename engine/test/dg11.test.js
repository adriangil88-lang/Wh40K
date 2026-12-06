// smoke DG: carga y registro de reglas/mejoras
const D=require('/home/claude/engine/detrules.js');const raw=require('/home/claude/engine/detachments_raw.json');
let bad=0;
for(const n of ['Virulent Vectorium','Mortarions Hammer','Champions of Contagion','Tallyband Summoners','Shamblerot Vectorium','Death Lords Chosen','Contagion Engines','Flyblown Host','Paragons of Putrescence']){
  const r=D.RULES[D.norm(n)]; if(!r||!r.install||(r.pending&&r.pending.length)){console.log('FALTA regla',n);bad++;}
  const d=raw.find(x=>x.name.replace(/[’']/g,'')===n.replace(/[’']/g,'')); for(const e of d.enhancements){ if(!D.bespFor({enhancement:{detachment:n}},e)&&!/Visions Of Virulence/i.test(e.name)){console.log('FALTA mejora',n,e.name);bad++;} } }
const s=require('/home/claude/engine/stratagems_11e.json');
console.log(bad?'FAIL':'OK dg'); process.exit(bad?1:0);
