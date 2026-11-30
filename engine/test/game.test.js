const assert=require('assert'); const {Game,strat,U,Dice}=require('../index');
const P={M:6,T:4,Sv:3,InSv:null,W:2,Ld:6,OC:2};
const bolter={name:'Bolt rifle',range:24,A:2,skill:3,S:4,AP:-1,D:1,abilities:['RAPID FIRE 1']};
const sword={name:'Sword',range:'Melee',A:3,skill:3,S:4,AP:0,D:1,abilities:[]};
function mk(owner,x,n,kw=['INFANTRY']){return U.mkUnit({owner,name:'U'+owner+'-'+x,keywords:kw,models:Array.from({length:n},(_,i)=>U.mkModel({prof:{...P},x:x,y:10+i*1.2,r:0.6,keywords:kw,weapons:[bolter,sword]}))});}
(async()=>{
  const a=mk(0,10,5),b=mk(1,20,5); const sc={areas:[],objectives:[{id:1,x:15,y:12}],board:{w:60,h:44}};
  const msgs=[]; const g=new Game({units:[a,b],scenario:sc,seed:7,stratagems:strat.core,notify:async m=>msgs.push(m),
    ask:async(k,p,pl,d)=>{ if(k==='selectUnitToShoot'&&pl.units[0].owner===0&&!pl.units[0].__s){pl.units[0].__s=1;return pl.units[0];} if(k==='selectUnitToShoot')return null; if(k==='selectUnitToCharge')return null; return d(); }});
  g.maxRounds=1; await g.playBattle();
  console.log(msgs.slice(0,8)); console.log('J2 supervivientes',U.alive(b).length,'CP',g.players.map(p=>p.cp));
  assert.strictEqual(g.players[0].cp,2); // cada jugador gana 1 CP por cada uno de los 2 turnos = 2
  assert(U.alive(b).length<5,'el disparo causó bajas');
  // Battle-shock: unidad a media fuerza
  console.log('game tests OK');
})().catch(e=>{console.error(e);process.exit(1)});
