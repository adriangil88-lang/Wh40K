// 13.06 Moving Vertically: la distancia subida y bajada se suma al recorrido; no se puede declarar menos que el cambio de altura real.
const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),M=require('../moves');const db=R.loadDB();
const u=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:0,count:1});const e=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1,count:1});
const g=new Game({units:[u,e],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});
const m=u.models[0];u.location='battlefield';m.x=10;m.y=10;m.z=0;m.onBattlefield=true;e.location='battlefield';e.models[0].x=50;e.models[0].y=40;e.models[0].onBattlefield=true;
const plan=(path,z,vert)=>({models:[{id:m.id,path,z,vert}]});
const r1=M.tryMove(g,u,plan([[10,12]],4,0),{maxFor:()=>5,moveType:'normal'});   // 2" + 4" de subida = 6" > 5"
assert.ok(!r1.ok&&r1.errors.some(x=>/se mueve 6\.00/.test(x)),'la subida de 4" cuenta aunque se declare vert 0: '+JSON.stringify(r1));
m.z=0;const r2=M.tryMove(g,u,plan([[10,11]],4,0),{maxFor:()=>5,moveType:'normal'});   // 1" + 4" = 5" justo
assert.ok(r2.ok,'1" + 4" vertical = 5" cabe en 5": '+JSON.stringify(r2));
m.z=0;m.x=10;m.y=10;const r3=M.tryMove(g,u,plan([[10,11]],0,2),{maxFor:()=>2.5,moveType:'normal'});   // subir y bajar 2": vert declarado se respeta
assert.ok(!r3.ok,'1" + 2" declarados = 3" > 2.5"');
console.log('OK');
