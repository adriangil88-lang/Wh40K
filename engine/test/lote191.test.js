const assert=require('assert');const R=require('../roster'),{Game}=require('../index');const db=R.loadDB();
(async()=>{const u=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:0}),e=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});
const g=new Game({units:[u,e],scenario:{areas:[],objectives:[],board:{w:60,h:44},deployment:[]},seed:1,stratagems:[]});
const kinds=[];g.notify=async(t)=>{console.log('N:',t)};g.ask=async(k,p,pl,d)=>{if(k==='setUpUnit'){kinds.push(pl.kind);const ms=pl.unit.models.filter(m=>!m.destroyed),step=2*Math.max(...ms.map(m=>m.r))+0.1,per=Math.ceil(Math.sqrt(ms.length));return{models:ms.map((m,i)=>({id:m.id,x:1.5+(i%2)*step,y:10+Math.floor(i/2)*step}))};}return d();};
u.location='reserves';u.models.forEach(m=>m.onBattlefield=false);e.location='battlefield';e.models.forEach((m,i)=>{m.onBattlefield=true;m.x=45+i*0.5;m.y=20;});
g.round=2;const ok=await g.ingressMove(u,0,{});
assert.ok(ok!==false,'ingress humano simulado');assert.strictEqual(u.location,'battlefield');assert.ok(kinds.includes('ingress'));
console.log('lote191 ok',kinds.join(','));})().catch(e=>{console.error(e.stack);process.exit(1);});
