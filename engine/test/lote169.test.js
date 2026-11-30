const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{const rh=R.makeUnit(db,'RHINO',{owner:0}),tac=R.makeUnit(db,'TACTICAL SQUAD',{owner:0}),int=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:0}),ch=R.makeUnit(db,'CHIMERA',{owner:0}),og=R.makeUnit(db,'BULLGRYN SQUAD',{owner:0,count:3}),en=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});
const {AI}=require('../ai');const ai=new AI(0,{},{eps:0,rng:()=>0.5});
const g=new Game({units:[rh,tac,int,ch,og,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:2,stratagems:[]});g.notify=async(m)=>{console.log('N',m)};const h=ai.handler(g);g.ask=async(k,p,pl,d)=>h(k,p,pl,d);UA.install(g);
const place=(u,x,y)=>{u.location='battlefield';u.models.forEach((m,i)=>{m.x=x+(i%5)*0.6;m.y=y+Math.floor(i/5)*0.6;m.onBattlefield=true;});};
place(rh,10,10);place(tac,10,13);place(int,10,16);place(ch,30,10);place(og,30,13);place(en,50,30);
assert.ok(g.canEmbark(tac,rh,{dist:6}),'Tactical cabe en Rhino');assert.ok(!g.canEmbark(int,rh,{dist:6}),'Intercessors (TACTICUS) no');
assert.strictEqual(ch.capacity.slots(og),9,'Ogryn ocupa 3 huecos cada uno');
await g.embark(tac,rh);assert.strictEqual(tac.location,'embarked');assert.strictEqual(rh.embarked.length,1);
// Transporte destruido: desembarque de emergencia
for(const m of rh.models){m.wounds=0;m.destroyed=true;}
await g.emergencyDisembark(rh,0);assert.strictEqual(tac.location,'battlefield','desembarque de emergencia');
console.log('lote169 ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
