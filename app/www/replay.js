'use strict';
// Repetición del turno rival (#56) y cámara guiada durante el turno rival (#57).
// Se engancha a los hooks del motor; graba un fotograma por acción visible (movimiento, disparo, combate, bajas, ardides, despliegue).
(function(){
const LSk='wh40k_replay_speed';
window.WHReplay=function(o){
 const g=o.game,B3=o.B3,mine=()=>o.mine(),draw=o.draw,stage=o.stage;
 let speed=+(o.LS(LSk)||1)||1;if(speed!==.5&&speed!==1)speed=1;
 let follow=o.LS('wh40k_follow')!=='0';
 let cur=null,lastRival=null,replaying=false,stopReq=false;
 const sleep=ms=>new Promise(r=>setTimeout(r,ms));
 const alive=m=>!m.destroyed&&m.x!=null&&m.onBattlefield!==false;
 const snap=()=>g.units.filter(u=>u.location==='battlefield').map(u=>({...u,models:u.models.filter(alive).map(m=>({...m}))}));
 const cent=u=>{const ms=(u&&u.models||[]).filter(alive);if(!ms.length)return null;return[ms.reduce((s,m)=>s+m.x,0)/ms.length,ms.reduce((s,m)=>s+m.y,0)/ms.length]};
 const nm=u=>u&&(u.name||(u.unit&&u.unit.name))||'?';
 const unitsOf=t=>[].concat(t||[]).map(x=>x&&x.unit&&x.models===undefined?x.unit:x).filter(x=>x&&x.models);
 // ---- subtítulo ----
 const cap=document.createElement('div');cap.setAttribute('data-rp','1');cap.style.cssText='position:absolute;left:8px;right:8px;bottom:8px;z-index:4;padding:6px 10px;background:#000b;border:1px solid #c9a24b;border-radius:8px;font-size:14px;color:#fff;display:none;pointer-events:none';stage.appendChild(cap);
 const showCap=t=>{if(!t){cap.style.display='none';return}cap.textContent=t;cap.style.display='block'};
 // ---- cámara ----
 let tw=0;
 async function look(pts,min){ if(!B3||!B3.controls||!pts.length)return;
  const cx=pts.reduce((s,p)=>s+p[0],0)/pts.length,cy=pts.reduce((s,p)=>s+p[1],0)/pts.length;
  let sep=0;for(const a of pts)for(const b of pts)sep=Math.max(sep,Math.hypot(a[0]-b[0],a[1]-b[1]));
  const ctl=B3.controls,cam=B3.camera,my=++tw;
  const off=cam.position.clone().sub(ctl.target);const d0=off.length()||40;const want=Math.max(min||24,Math.min(75,sep*1.2+20));off.setLength(want);
  const t0=ctl.target.clone(),p0=cam.position.clone(),t1=t0.clone().set(cx,0,cy),p1=t1.clone().add(off);
  const dur=650/speed,s=performance.now();
  await new Promise(res=>{const f=()=>{if(my!==tw){res();return}const k=Math.min(1,(performance.now()-s)/dur),e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;
   ctl.target.lerpVectors(t0,t1,e);cam.position.lerpVectors(p0,p1,e);ctl.update();if(k<1)requestAnimationFrame(f);else res()};f()});
 }
 // ---- grabación ----
 function frame(label,pts){ if(!cur)return null; const f={label,pts:pts||[],snap:snap(),round:g.round,phase:g.phase};cur.frames.push(f);return f }
 async function act(label,pts){ // llamado desde los hooks
  const f=frame(label,pts); if(!cur||replaying||(o.fast&&o.fast()))return;
  if(cur.rival&&follow){draw(g);showCap(label);await look(pts.filter(Boolean),22);await sleep(850/speed)}
 }
 const on=(n,fn)=>g.on(n,async(_g,...a)=>{try{await fn(...a)}catch(e){console.error('replay',n,e)}});
 on('startOfTurn',async p=>{cur={rival:p!==mine(),player:p,round:g.round,frames:[]};frame('Inicio del turno',[]);
   if(cur.rival&&follow)showCap(`Turno del rival · ronda ${g.round}`)});
 on('endOfTurn',async p=>{if(cur&&cur.rival){lastRival=cur;showCap('');refresh()}cur=null;});
 on('unitMoved',async(u,t)=>act(`${nm(u)}: ${({advance:'avanza',fallback:'se retira',normal:'mueve'})[t]||'mueve'}`,[cent(u)]));
 on('unitSetUp',async u=>act(`${nm(u)} entra en el campo de batalla`,[cent(u)]));
 on('unitSelectedToShoot',async u=>act(`${nm(u)} dispara`,[cent(u)]));
 on('targetsSelected',async(u,t)=>{const T=unitsOf(t);act(`${nm(u)} dispara a ${T.map(nm).join(', ')||'…'}`,[cent(u),...T.map(cent)])});
 on('unitSelectedToFight',async u=>act(`${nm(u)} combate`,[cent(u)]));
 on('meleeTargeted',async(u,v)=>act(`${nm(u)} ataca a ${nm(v)}`,[cent(u),cent(v)]));
 on('unitDestroyed',async u=>{const c=cent({models:u.models.map(m=>m)});act(`${nm(u)} destruida`,[])});
 on('stratagemUsed',async(d,pl,t)=>act(`Ardid: ${d&&d.name||'?'}${t&&t.name?` sobre ${t.name}`:''}`,[t&&t.models?cent(t):null].filter(Boolean)));
 // ---- reproducción ----
 async function play(){ if(replaying)return; if(!lastRival||!lastRival.frames.length){return}
  replaying=true;stopReq=false;const ov=document.createElement('div');ov.setAttribute('data-rp','1');ov.style.cssText='position:absolute;top:8px;right:8px;z-index:5;display:flex;gap:6px';
  const mk=(t,f)=>{const b=document.createElement('button');b.textContent=t;b.style.cssText='padding:6px 10px;border-radius:8px;border:1px solid #c9a24b;background:#14161a;color:#fff;font:inherit';b.onclick=f;ov.appendChild(b);return b};
  const sp=mk(speed===.5?'x½':'x1',()=>{speed=speed===.5?1:.5;sp.textContent=speed===.5?'x½':'x1';o.LS(LSk,String(speed))});mk('✕ Cerrar',()=>{stopReq=true});stage.appendChild(ov);
  try{ const B=B3; for(const f of lastRival.frames){ if(stopReq)break; if(B)await B.setUnits(f.snap,new Set());showCap(f.label);if(f.pts.filter(Boolean).length)await look(f.pts.filter(Boolean),22);
     let w=900;while(w>0&&!stopReq){await sleep(50);w-=50*speed} } }
  finally{ov.remove();showCap('');replaying=false;draw(g)} }
 // ---- botones ----
 const bar=o.bar;const mkb=(t,f)=>{const b=document.createElement('button');b.setAttribute('data-rp','1');b.textContent=t;b.onclick=f;bar.appendChild(b);return b};
 const bRep=mkb('⏪ Repetir turno rival',()=>play());
 const bSp=mkb('Velocidad: '+(speed===.5?'x½':'normal'),()=>{speed=speed===.5?1:.5;o.LS(LSk,String(speed));bSp.textContent='Velocidad: '+(speed===.5?'x½':'normal')});
 const bFo=mkb('Cámara guía: '+(follow?'sí':'no'),()=>{follow=!follow;o.LS('wh40k_follow',follow?'1':'0');bFo.textContent='Cámara guía: '+(follow?'sí':'no')});
 function refresh(){bRep.disabled=!lastRival||lastRival.frames.length<2;bRep.style.opacity=bRep.disabled?.5:1}refresh();
 return{play,get speed(){return speed},isReplaying:()=>replaying,last:()=>lastRival};
};
})();
