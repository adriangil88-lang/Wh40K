#!/usr/bin/env node
// Auditoría de modelos 3D: por ejército, fichas con modelo exacto del mod / alias del mismo modelo / sustituto (proxy) / sin modelo.
const fs=require('fs'),path=require('path'),R=path.join(__dirname,'..');
const db=require(path.join(R,'engine/units_db.json')),cat=JSON.parse(fs.readFileSync(path.join(R,'app/www/data/units.json'))),u3=JSON.parse(fs.readFileSync(path.join(R,'app/www/data/u3d.json')));
let AL={};try{AL=JSON.parse(fs.readFileSync(path.join(R,'app/www/data/unit_alias.json')))}catch(e){}
const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[’'`´]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const sing=s=>s.split(' ').map(w=>w.length>3?w.replace(/(es|s)$/,''):w).join(' ');
const idx=new Map(),idx2=new Map();cat.forEach((x,i)=>{if(!x.c||!(u3[i]||[]).length)return;[x.n,...(x.a||[])].forEach(n=>{const k=norm(n);if(k&&!idx.has(k))idx.set(k,i);const k2=sing(k);if(k2&&!idx2.has(k2))idx2.set(k2,i)})});
const al=new Map(Object.entries(AL).map(([k,v])=>[norm(k),v]));
const res=new Map();
for(const u of db){const nm=u.name;if(res.has(nm))continue;const k=norm(nm);let r,t;
  if(al.has(k)){const v=al.get(k);r=v.i;t=v.t==='A'?'alias':'proxy'}
  else if(idx.has(k)||idx2.has(sing(k))){r=idx.get(k)??idx2.get(sing(k));t='exacto'}
  else{for(const [kk,i] of idx2)if(kk.length>5&&(kk.includes(sing(k))||sing(k).includes(kk))){r=i;t='aprox';break}}
  res.set(nm,{t:t||'sin',i:r,f:(u.faction_keywords||u.faction||[]).toString().split(',')[0]||'?'})}
const by={};for(const [n,v] of res){(by[v.f]=by[v.f]||{n:0,exacto:0,alias:0,aprox:0,proxy:0,sin:0}).n++;by[v.f][v.t]++}
const rows=Object.entries(by).sort((a,b)=>b[1].n-a[1].n);const tot={n:0,exacto:0,alias:0,aprox:0,proxy:0,sin:0};
let md='| Ejército | Fichas | Modelo propio (exacto) | Mismo modelo otro nombre | Aproximado por nombre | Sustituto | Sin modelo |\n|---|---|---|---|---|---|---|\n';
for(const [f,v] of rows){md+=`| ${f} | ${v.n} | ${v.exacto} | ${v.alias} | ${v.aprox} | ${v.proxy} | ${v.sin} |\n`;for(const k in tot)tot[k]+=v[k]}
md+=`| **Total** | ${tot.n} | ${tot.exacto} | ${tot.alias} | ${tot.aprox} | ${tot.proxy} | ${tot.sin} |\n`;
console.log(md);
if(process.argv.includes('-v'))for(const [n,v] of res)if(v.t==='aprox'||v.t==='proxy'||v.t==='alias')console.log(v.t,'|',n,'=>',cat[v.i]?.n);
fs.writeFileSync('/tmp/audit3d.md',md);
