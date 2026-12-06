const D=require('../detrules.js');const raw=require('../detachments_raw.json');let bad=0;
for(const n of ['Grand Coven','Changehost of Deceit','Warpmeld Pact','Rubricae Phalanx','Warpforged Cabal']){const d=raw.find(x=>x.name.replace(/[’']/g,'')===n.replace(/[’']/g,''));for(const e of d.enhancements){if(!D.bespFor({enhancement:{detachment:n}},e)){console.log('FALTA',n,e.name);bad++;}}}
console.log(bad?'FAIL':'OK ts');process.exit(bad?1:0);
