const assert=require('assert'); const {Game}=require('../index'); const R=require('../roster'); const S=require('../strat');
(async()=>{ const db=R.loadDB();
  const h=R.makeUnit(db,'HIVE TYRANT',{owner:0,count:1}), t=R.makeUnit(db,'TERMAGANTS',{owner:0,count:10}), far=R.makeUnit(db,'TERMAGANTS',{owner:0,count:10}), e=R.makeUnit(db,'BOYZ',{owner:1,count:10});
  h.sheet.rules.abilities.push({name:"Will of the Hive Mind",text:"Once per battle round, one model from your army with this ability can use it when a friendly TYRANIDS unit within 12\" of that model is targeted with a Stratagem. If it does, reduce the CP cost of that usage of that Stratagem by 1CP."});   // v1.7 sustituyó esta habilidad en los datos: se inyecta para seguir probando la mecánica
const g=new Game({units:[h,t,far,e],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:2,stratagems:[]}); g.notify=async()=>{}; g.units.forEach(x=>x.location='battlefield');
  g.unitDist=(a,b)=>a===far||b===far?30:5; g.askFn=async(k,p,pl,x)=>k==='useCpReduce'?true:x();
  const def={name:'TEST',cp:2,apply:async()=>true};
  g.players[0].cp=5; await S.use(g,0,def,t,{},{}); assert.strictEqual(g.players[0].cp,4,'aura reduce 1PC (cuesta 1)');
  g.stratUse=[]; g.players[0].cp=5; await S.use(g,0,def,t,{},{}); assert.strictEqual(g.players[0].cp,3,'una vez por ronda');
  g.round=2; g.stratUse=[]; g.players[0].cp=5; await S.use(g,0,def,far,{},{}); assert.strictEqual(g.players[0].cp,3,'fuera de 12" no reduce');
  g.stratUse=[]; g.players[0].cp=5; await S.use(g,0,def,t,{},{}); assert.strictEqual(g.players[0].cp,4,'nueva ronda');
  console.log('lote81 OK'); })().catch(x=>{console.error(x.stack||x.message);process.exit(1)});
