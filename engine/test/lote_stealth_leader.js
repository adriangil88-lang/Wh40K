// 24.33: «si TODOS los modelos de la unidad tienen la habilidad». Un líder adjunto sin Stealth anula la cobertura por Stealth.
const assert=require('assert');const R=require('../roster'),T=require('../terrain'),U=require('../unit');const db=R.loadDB();
let done=0;
for(const d of db){ if(!d.points||d.legends)continue; let u;try{u=R.makeUnit(db,d.name,{owner:1});}catch(e){continue;}
  if(!u.models.every(m=>U.modelKw(m).includes('STEALTH')))continue;
  const a=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:0}); a.models.forEach(m=>{m.x=0;m.y=0;});u.models.forEach((m,i)=>{m.x=30+i;m.y=0;m.onBattlefield=true;});
  const env={allModels:[],scenario:{areas:[],objectives:[],board:{w:60,h:44}}};
  const bg=[...u.models]; const lm=U.mkModel({prof:{...u.models[0].prof},weapons:[],r:u.models[0].r||.6,x:35,y:0,onBattlefield:true}); lm.unit=u; u.models.push(lm);
  const kb=[...u.keywords];u.components=[{unit:u,role:'bodyguard',models:bg,keywords:kb,name:u.name},{unit:u,role:'leader',models:[lm],keywords:['CHARACTER','INFANTRY'],name:'L'}];
  u.keywords=[...new Set([...kb,'CHARACTER','INFANTRY'])];
  assert.strictEqual(T.hasCover(a.models[0],u,env,{}),false,'líder sin Stealth debe anular la cobertura: '+d.name);
  u.components[1].keywords.push('STEALTH');
  assert.strictEqual(T.hasCover(a.models[0],u,env,{}),true,'líder con Stealth: cobertura: '+d.name); if(++done>=5)break;}
assert.ok(done>=3);console.log('lote_stealth_leader ok',done);
