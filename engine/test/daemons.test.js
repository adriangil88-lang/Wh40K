const assert=require('assert');const {Game,U}=require('../index');const R=require('../roster');
(async()=>{const db=R.loadDB();
 const mk=(o,n,c,x,y=20)=>{const u=R.makeUnit(db,n,{owner:o,count:c});u.location='battlefield';U.alive(u).forEach((m,i)=>{m.x=x+(i%5)*1.3;m.y=y+Math.floor(i/5)*1.3});return u};
 const bl=mk(0,'BLOODLETTERS',10,5),en=mk(1,'INTERCESSOR SQUAD',5,10,22),far=mk(1,'TERMINATOR SQUAD',5,50,22);
 const g=new Game({units:[bl,en,far],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});
 g.areaPred=(k,p)=>p===0?(x,y)=>y<15:(x,y)=>y>45;g.unitWithin=(ms,pr)=>ms.some(m=>pr(m.y,m.x));g.turn=1;g.phase='command';g.round=1;
 const msgs=[];g.notify=async m=>{msgs.push(m)};require('../armyrules').install(g);
 const ld=Math.min(...U.alive(bl).map(m=>m.prof.Ld));
 // Daemonic Manifestation: +1 y curación/retorno
 bl.models.slice(0,4).forEach(m=>m.destroyed=true); const r=U.battleShockRoll(bl,{twoD6:()=>ld-1}); assert(r.success&&r.roll===ld,'+1 al battle-shock'); assert(U.alive(bl).length>6,'retorna modelos'); 
 // enemigo en la sombra (dentro de ... no, en la zona de despliegue del demonio)
 en.models.forEach(m=>{m.x=5;m.y=22}); const eld=Math.min(...U.alive(en).map(m=>m.prof.Ld)); const w0=U.alive(en).reduce((a,m)=>a+m.wounds,0);
 const r2=U.battleShockRoll(en,{twoD6:()=>eld}); assert(!r2.success&&r2.roll===eld-1,'-1 al enemigo'); assert(U.alive(en).reduce((a,m)=>a+m.wounds,0)<w0||U.alive(en).length<5,'D3 MW');
 const r3=U.battleShockRoll(far,{twoD6:()=>Math.min(...U.alive(far).map(m=>m.prof.Ld))}); assert(r3.success,'enemigo lejos no afectado');
 console.log(msgs.join('\n'));console.log('daemons OK');
})().catch(e=>{console.error(e);process.exit(1)});
