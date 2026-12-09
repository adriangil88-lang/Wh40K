// Las palabras clave de los modelos reales (INFANTRY, FLY, TOWERING) se leen con modelKw: antes m.keywords estaba vacío y Oculto/cobertura/FLY nunca se activaban
const assert=require('assert');const R=require('../roster'),T=require('../terrain'),{Game}=require('../index'),U=require('../unit');const db=R.loadDB();
const sc={areas:[{id:'D',poly:[[30,0],[40,0],[40,10],[30,10]],features:[{id:'d1',category:'dense',poly:[[31,4.7],[32,4.7],[32,5.3],[31,5.3]],height:6}]}],objectives:[],board:{w:60,h:44},deployment:[]};
const u=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1}),a=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:0});
const g=new Game({units:[u,a],scenario:sc,seed:1,stratagems:[]});
u.models.forEach((m,i)=>{m.x=35+(i%3);m.y=5+Math.floor(i/3);m.onBattlefield=true;});a.models.forEach(m=>{m.x=10;m.y=5;m.onBattlefield=true;});
assert.ok(T.isHidden(u.models[0],sc,{turn:3,prevTurn:2}),'Intercessors reales en terreno denso deben estar ocultos (13.09)');
const bat=R.makeUnit(db,'DAEMON PRINCE OF SLAANESH WITH WINGS',{owner:0});new Game({units:[bat],scenario:sc,seed:1,stratagems:[]});
assert.ok(bat.models.every(m=>U.modelKw(m).includes('FLY')),'FLY');
console.log('lote_kw_terrain ok');
