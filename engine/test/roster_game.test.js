const assert=require('assert'); const {Game,strat,U}=require('../index'); const R=require('../roster'); const db=R.loadDB();
(async()=>{
  const a=R.makeUnit(db,'Battle Sisters Squad',{owner:0,count:10}), b=R.makeUnit(db,'Intercessor Squad',{owner:1,count:10});
  a.models.forEach((m,i)=>{m.x=10;m.y=8+i*1.3}); b.models.forEach((m,i)=>{m.x=20;m.y=8+i*1.3});
  const sc={areas:[],objectives:[{id:1,x:15,y:12}],board:{w:60,h:44}}; const msgs=[];
  const g=new Game({units:[a,b],scenario:sc,seed:3,stratagems:strat.core,notify:async m=>msgs.push(m),
   ask:async(k,p,pl,d)=>{ if(k==='selectUnitToShoot'&&pl.units[0].owner===0&&!pl.units[0].__s){pl.units[0].__s=1;return pl.units[0];} if(k==='selectUnitToShoot')return null; if(k==='selectUnitToCharge')return null; return d(); }});
  g.maxRounds=1; await g.playBattle();
  console.log('Intercessors supervivientes',U.alive(b).length,'/10; mensajes',msgs.length);
  assert(U.alive(b).length<10,'las armas de la ficha causaron bajas'); console.log('roster_game OK');
})().catch(e=>{console.error(e);process.exit(1)});
