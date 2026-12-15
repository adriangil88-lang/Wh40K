const E=require('../engine/effects'),fs=require('fs');
const cat=require('../engine/stratagems_11e.json');const vig=require('../engine/detachments_11e_vigentes.json').vigentes;
const V=new Set();for(const k of Object.keys(vig))for(const d of vig[k])V.add(d.toUpperCase());
let n=0,man=0;const out=[];
for(const c of cat){ if(!c.effect||!c.detachment||!V.has(String(c.detachment).toUpperCase()))continue; if(c.ed&&c.ed!=='11e')continue; n++;
  let r;try{r=E.parseEffect(c.effect)}catch(e){r={ops:[],unparsed:[c.effect]}}
  const u=(r.unparsed||[]).filter(x=>!/^(designer's note|or:?)$/i.test(x)); if(u.length){man++;out.push({f:c.faction,d:c.detachment,n:c.name,u:u.map(x=>x.slice(0,200))});}}
fs.writeFileSync('/tmp/census_estratagemas.json',JSON.stringify(out));console.log('estratagemas vigentes',n,'con frases sin parsear',man);
const bd={};for(const o of out)bd[o.f]=(bd[o.f]||0)+1;console.log(JSON.stringify(bd));
