const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{const sm=R.makeUnit(db,'SPORE MINES',{owner:0}),cy=R.makeUnit(db,'CYCLOPS DEMOLITION VEHICLE',{owner:0}),en=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});
const g=new Game({units:[sm,cy,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();UA.install(g);
[sm,cy,en].forEach(u=>u.location='battlefield');
sm.models.forEach((m,i)=>{m.x=10;m.y=10+i*1.0;m.onBattlefield=true;});cy.models.forEach(m=>{m.x=40;m.y=30;m.onBattlefield=true;});
en.models.forEach((m,i)=>{m.x=11.5;m.y=10+i*0.2;m.onBattlefield=true;});
const w0=en.models.filter(m=>!m.destroyed).reduce((s,m)=>s+m.wounds,0),n0=sm.models.filter(m=>!m.destroyed).length;
g.phase='movement';await g.trigger('unitMoved',en,'normal');
const n1=sm.models.filter(m=>!m.destroyed).length;assert.ok(n1<n0,'spore mines cercanas se destruyen '+n0+'->'+n1);
assert.strictEqual(cy.models.filter(m=>!m.destroyed).length,1,'Cyclops lejos no se destruye');
// Cyclops cerca: se destruye sin Deadly Demise
cy.models.forEach(m=>{m.x=11.8;m.y=9;});await g.trigger('unitMoved',en,'normal');
assert.strictEqual(cy.models.filter(m=>!m.destroyed).length,0,'Cyclops destruido');assert.ok(cy.models[0].noDeadlyDemise);
console.log('lote193 ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
