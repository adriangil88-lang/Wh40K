const assert=require('assert'); const {Game}=require('../index'); const R=require('../roster'); const U=require('../unit');
(async()=>{
  const db=R.loadDB(); const D=Array.isArray(db)?db:Object.values(db); let ps; for(const u of D){try{const x=R.makeUnit(db,u.name,{owner:0,count:1}); if(U.unitKeywords(x).has('ANATHEMA PSYKANA')){ps=u.name;break;}}catch(e){}}
  const a=R.makeUnit(db,ps,{owner:0,count:1}), e=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1,count:10}); for(const u of [a,e]) u.location='battlefield';
  a.models[0].x=20;a.models[0].y=20; e.models.forEach((m,i)=>{m.x=26;m.y=15+i}); e.models.slice(7).forEach(m=>{m.destroyed=true});   // 7 de 10: bajo Starting Strength, no bajo la mitad
  const g=new Game({units:[a,e],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:5,stratagems:[]}); g.players[0].detachment='Null Maiden Vigil'; const notes=[]; g.notify=async m=>notes.push(m); g.askFn=async(k,p,pl,d)=>d();
  require('../detrules').install(g); g.dice.d6=()=>1;
  await g.phase_command(1); assert(notes.some(n=>/INTERCESSOR SQUAD.*battle-shock/.test(n)),'test de battle-shock obligatorio');
  console.log('nullmaiden OK',ps);
})().catch(x=>{console.error(x);process.exit(1)});
