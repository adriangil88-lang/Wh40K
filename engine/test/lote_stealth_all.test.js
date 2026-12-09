// 24.33 Stealth: toda unidad real cuyos modelos TODOS tienen Stealth tiene cobertura contra cualquier ataque a distancia (terreno vacío)
const assert=require('assert');const R=require('../roster'),T=require('../terrain'),U=require('../unit');const db=R.loadDB();
let n=0;
for(const d of db){ if(!d.points||d.legends)continue; let u;try{u=R.makeUnit(db,d.name,{owner:1});}catch(e){continue;}
  if(!u.models.every(m=>U.modelKw(m).includes('STEALTH')))continue; n++;
  const a=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:0}); a.models.forEach(m=>{m.x=0;m.y=0;});u.models.forEach((m,i)=>{m.x=30+i;m.y=0;m.onBattlefield=true;});
  assert.strictEqual(T.hasCover(a.models[0],u,{scenario:{areas:[],objectives:[],board:{w:60,h:44}}},{}),true,'sin cobertura Stealth: '+d.name);
  assert.strictEqual(T.hasCover(a.models[0],u,{scenario:{areas:[],objectives:[],board:{w:60,h:44}}},{ignoresCover:true}),false,'IGNORES COVER debe anular Stealth: '+d.name);}
assert.ok(n>20);console.log('lote_stealth_all ok',n);
