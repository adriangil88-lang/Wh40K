const assert=require('assert'); const {Game}=require('../index'); const R=require('../roster'); const U=require('../unit');
(async()=>{
  const db=R.loadDB(); const j=R.makeUnit(db,'ATALAN JACKALS',{owner:0,count:5}), e=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1,count:5}); for(const u of [j,e]) u.location='battlefield';
  j.models.forEach((m,i)=>{m.x=30+i*0.5;m.y=22}); e.models.forEach((m,i)=>{m.x=50;m.y=40+i*0.5});
  const g=new Game({units:[j,e],scenario:{areas:[],objectives:[{id:1,x:30,y:22}],board:{w:60,h:44}},seed:5,stratagems:[]}); g.players[0].detachment='Outlander Claw'; g.notify=async()=>{}; g.askFn=async(k,p,pl,d)=>d(); require('../detrules').install(g);
  g.updateObjectives(); assert.strictEqual(g.scenario.objectives[0].controller,0,'controlo'); await g.trigger('endOfCommand',0); assert.strictEqual(g.scenario.objectives[0].secured,0,'asegurado');
  j.models.forEach(m=>{m.x=5;m.y=5}); g.updateObjectives(); assert.strictEqual(g.scenario.objectives[0].controller,0,'sigue bajo control sin tropas');
  console.log('outlander OK');
})().catch(x=>{console.error(x);process.exit(1)});
