const D=require('../detrules.js');const raw=require('../detachments_raw.json');let bad=0;
for(const n of ['Daemonic Incursion','Shadow Legion','Blood Legion','Legion of Excess','Plague Legion','Scintillating Legion']){const d=raw.find(x=>x.name.replace(/[’']/g,'')===n.replace(/[’']/g,''));for(const e of d.enhancements){if(!D.bespFor({enhancement:{detachment:n}},e)){console.log('FALTA',n,e.name);bad++;}}}
console.log(bad?'FAIL':'OK dm');process.exit(bad?1:0);
