// 20.04 / 24.09: un ingress a ≤8" de un enemigo debe rechazarse (directo, para fijar lo que el oráculo no ve)
const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),G=require('../geom');const db=R.loadDB();
(async()=>{const u=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:0}),e=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});
const g=new Game({units:[u,e],scenario:{areas:[],objectives:[],board:{w:60,h:44},deployment:[]},seed:1,stratagems:[]});
let asks=0;g.notify=async()=>{};
g.ask=async(k,p,pl,d)=>{if(k==='setUpUnit'){asks++;const ms=pl.unit.models.filter(m=>!m.destroyed),step=2*Math.max(...ms.map(m=>m.r))+0.1;const x0=asks===1?1.5:1.5;const y0=asks===1?18:2;return{models:ms.map((m,i)=>({id:m.id,x:x0+(i%2)*step,y:y0+Math.floor(i/2)*step}))};}return d();};
u.location='reserves';u.models.forEach(m=>m.onBattlefield=false);
e.location='battlefield';e.models.forEach((m,i)=>{m.onBattlefield=true;m.x=8+(i%2)*1.3;m.y=20+Math.floor(i/2)*1.3;});
g.round=2;await g.ingressMove(u,0,{});
const foes=e.models.filter(m=>!m.destroyed);
if(u.location==='battlefield')for(const m of u.models.filter(m=>!m.destroyed))for(const o of foes)assert.ok(G.hdist(m,o)>8,'ingress a ≤8" aceptado: '+G.hdist(m,o));
assert.ok(asks>=1);console.log('lote_ingress8 ok asks='+asks+' loc='+u.location);})().catch(e=>{console.error(e.stack);process.exit(1);});
