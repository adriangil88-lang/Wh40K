const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),U=require('../unit');const db=R.loadDB();
(async()=>{
const m=R.makeUnit(db,'MEMNYR STRATEGIST',{owner:0}),d=R.makeUnit(db,'DOOM SCYTHE',{owner:0}),e=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});
[m,d,e].forEach(u=>u.location='battlefield');m.models.forEach(x=>{x.x=10;x.y=10;x.onBattlefield=true});d.models.forEach(x=>{x.x=10;x.y=30;x.onBattlefield=true});e.models.forEach((x,j)=>{x.x=30;x.y=30+j;x.onBattlefield=true});
const sc={areas:[],objectives:[{x:10,y:10,r:0,id:1}],board:{w:60,h:44}};
const g=new Game({units:[m,d,e],scenario:sc,seed:3,stratagems:[]});g.notify=async()=>{};let ans='Ganar 1 YP';g.ask=async(q,p,o,df)=>q==='chooseAbilityOption'?ans:df();UA.install(g);
g.players[0].res={YP:0};g.updateObjectives();
if(sc.objectives[0].controller===0){await g.trigger('endOfCommand',0);assert.strictEqual(g.players[0].res.YP,1,'gana 1 YP');}else console.log('objetivo no controlado en test');
const w=d.models[0].weapons.find(x=>/heavy death ray/i.test(x.name));
if(w){ans='Duck for cover';const n0=(g.activeEffects||[]).length;g.active=0;g.phase='shooting';await g.trigger('targetsSelected',d,[e],{},[{model:d.models[0],weapon:w,targets:[{unit:e}]}]);assert.strictEqual((g.activeEffects||[]).length,n0+1,'efecto duck');await g.trigger('startOfShooting');assert.strictEqual((g.activeEffects||[]).length,n0,'efecto terminado');}else console.log('sin heavy death ray');
console.log('lote424 ok');})().catch(x=>{console.error(x);process.exit(1)});
