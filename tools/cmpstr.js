const S=require('/home/claude/engine/stratagems_11e.json'),D=require('/home/claude/engine/detachments_raw.json');
const N=t=>String(t||'').toLowerCase().replace(/[\u2018\u2019']/g,'').replace(/[\u201c\u201d]/g,'"').replace(/[\[\]]/g,'').replace(/[\/\-–—]/g,' ').replace(/[^a-z0-9+" ]/g,' ').replace(/\s+/g,' ').trim();
const idx={};for(const s of S)(idx[N(s.detachment)+'|'+N(s.name)]||=[]).push(s);
let tot=0,miss=0,cpd=0,whend=0,tgtd=0,effd=0;const ex=[];
for(const d of D)for(const x of (d.stratagems||[])){tot++;const t=String(x.text||'');const g=k=>{const m=new RegExp('(?:^|\\n)'+k+':\\s*([\\s\\S]*?)(?=\\n(?:WHEN|TARGET|EFFECT|RESTRICTIONS):|$)').exec(t);return m?m[1]:''};
 const c=idx[N(d.name)+'|'+N(x.name)]||idx[N(d.wahapedia_name||'')+'|'+N(x.name)];if(!c){miss++;if(ex.length<6)ex.push('MISS '+d.name+' / '+x.name);continue}
 const s=c[0];const cp=+String(x.cp).replace(/\D/g,'');if(cp!==+s.cp){cpd++;if(ex.length<30)ex.push(`CP ${d.name}/${x.name}: lit ${cp} vs ${s.cp}`)}
 if(N(g('WHEN'))!==N(s.when)){whend++;}
 if(N(g('TARGET'))!==N(s.target)){tgtd++;}
 const e=N(g('EFFECT')),e2=N(s.effect);if(e!==e2){effd++;if(ex.length<30&&effd<8)ex.push(`EFF ${d.name}/${x.name}\n  LIT: ${e.slice(0,160)}\n  ENG: ${e2.slice(0,160)}`)}}
console.log({tot,miss,cpd,whend,tgtd,effd});console.log(ex.join('\n'));
