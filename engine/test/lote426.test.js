const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),U=require('../unit');const db=R.loadDB();
(async()=>{
const k=R.makeUnit(db,'KASTELAN ROBOTS',{owner:0}),d=R.makeUnit(db,'CYBERNETICA DATASMITH',{owner:0});
[k,d].forEach((u,i)=>{u.location='battlefield';u.models.forEach((m,j)=>{m.x=10+j*3;m.y=5+i*5;m.onBattlefield=true})});
const g=new Game({units:[k,d],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async(m)=>{console.log('N',m)};let pick='Conqueror Protocol';g.ask=async(q,p,o,df)=>q==='chooseAbilityOption'?pick:df();
UA.install(g);g.attachUnits(k,d);const T0=k.models[0].prof.T,Td=d.models[0].prof.T;
await g.trigger('startOfBattle');assert.strictEqual(k.models[0].prof.T,T0+1,'Aegis: T+1 a Kastelan');assert.strictEqual(d.models[0].prof.T,Td,'el líder no cambia');
await g.trigger('startOfCommand',0);assert.strictEqual(k.models[0].prof.T,T0,'Aegis termina al cambiar de protocolo');
console.log('lote426 ok');})().catch(x=>{console.error(x);process.exit(1)});
