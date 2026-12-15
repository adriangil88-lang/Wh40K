const D=require('../engine/detrules');const vig=require('../engine/detachments_11e_vigentes.json').vigentes;
let n=0,none=[],pend=[];
for(const f of Object.keys(vig))for(const d of vig[f]){n++;const r=D.RULES[D.norm(d)]||(D.RULES11&&D.RULES11[D.norm(d)]);if(!r){none.push(f+' / '+d);continue}
  const p=(r.pending||[]).filter(s=>!/^\[?FAQ|^Q:|^A:|^Show|^Restrictions/.test(s)&&!/can:$/.test(s));if(p.length)pend.push([f+' / '+d,p.map(x=>x.slice(0,160))]);}
console.log('destacamentos vigentes',n,'sin regla',none.length,'con pendientes',pend.length);console.log(none.slice(0,30).join('\n'));for(const p of pend.slice(0,40))console.log(p[0],'=>',JSON.stringify(p[1]).slice(0,360));
