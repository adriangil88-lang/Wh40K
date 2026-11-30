const assert=require('assert'); const {Game,strat,U}=require('../index'); const R=require('../roster'); const C=require('../strat_catalog');
const db=R.loadDB(); const cat=require('./../stratagems_11e.json');
const dets=C.detachments(cat); assert(Object.keys(dets).length>=10); console.log('facciones',Object.keys(dets).length,'destacamentos',Object.values(dets).flat().length);
const defs=C.forDetachment(cat,'World Eaters','Berzerker Warband'); assert(defs.length>=3,'defs WE'); console.log(defs.map(d=>d.name+' '+d.cp+'PC '+d.windows.join('/')));
(async()=>{
  const a=R.makeUnit(db,'Khorne Berzerkers',{owner:0,count:10}), b=R.makeUnit(db,'Intercessor Squad',{owner:1,count:5});
  a.models.forEach((m,i)=>{m.x=10;m.y=8+i*1.3}); b.models.forEach((m,i)=>{m.x=20;m.y=8+i*1.3});
  const used=[]; const g=new Game({units:[a,b],scenario:{areas:[],objectives:[{id:1,x:15,y:12}],board:{w:60,h:44}},seed:5,stratagems:[...strat.core,...defs],notify:async m=>used.push(m),
    ask:async(k,p,pl,d)=>{ if(k==='useStratagem'&&p===0){const o=pl.options.find(x=>/APOPLECTIC/.test(x.name)); if(o) return {name:o.name,target:o.targets[0]};} if(k==='selectUnitToShoot')return null; if(k==='selectUnitToCharge')return null; return d(); }});
  g.maxRounds=1; await g.playBattle();
  console.log(used.filter(m=>/APOPLECTIC/i.test(m)).slice(0,2)); assert(used.some(m=>/APOPLECTIC FRENZY/i.test(m)),'se usó la estratagema del catálogo');
  console.log('catalog OK');
})().catch(e=>{console.error(e);process.exit(1)});
