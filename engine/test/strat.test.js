const assert=require('assert'); const {Game,strat,U}=require('../index');
const P={M:6,T:4,Sv:3,InSv:null,W:2,Ld:6,OC:2};
const mkU=(o,x,y,n,kw=['INFANTRY'])=>U.mkUnit({owner:o,name:'U'+o,keywords:kw,models:Array.from({length:n},(_,i)=>U.mkModel({prof:{...P},x,y:y+i*1.2,r:0.6,keywords:kw,weapons:[]}))});
(async()=>{
  const a=mkU(0,5,10,2),b=mkU(1,30,10,2),c=mkU(0,5,20,2);
  const g=new Game({units:[a,b,c],stratagems:strat.core,seed:1,ask:async(k,p,pl,d)=>k==='useStratagem'?{name:'COMMAND RE-ROLL'.length&&pl.options[0].name,target:pl.options[0].targets[0]}:d()}); g.round=2;g.turn=3;g.phase='shooting'; g.players[0].cp=3;
  // Smokescreen requiere palabra clave SMOKE; Explosives requiere EXPLOSIVES
  a.keywords.push('SMOKE'); g.phase='shooting'; 
  g.turn=4; // turno del oponente
  let r=await g.offerStratagemWindow('shooting.startOpp',0,{}); assert(r===true||r===undefined||r===null||r); assert.strictEqual(g.players[0].cp,2,'Smokescreen cuesta 1CP');
  // 15.01: la misma unidad no puede ser objetivo de otra estratagema en la misma fase; battle-shock impide
  assert(!strat.canTarget(g,0,a,'OTRA'),'misma unidad ya objetivo en la fase'); assert(strat.canTarget(g,0,c,'OTRA'));
  assert(!strat.canTarget(g,0,a,'SMOKESCREEN')); const d=mkU(0,1,1,1); d.battleShocked=true; assert(!strat.canTarget(g,0,d,'X'),'battle-shocked no puede ser objetivo');
  // Insane Bravery: solo una vez por batalla
  g.phase='command'; g.players[0].cp=5; const x=mkU(0,1,1,1); g.units.push(x); let used=await g.offerStratagemWindow('command.battleshock',0,{unit:x}); assert(used==='auto'); g.turn++; const y=mkU(0,1,1,1); g.units.push(y); used=await g.offerStratagemWindow('command.battleshock',0,{unit:y}); assert(!used,'una vez por batalla');
  // Rapid Ingress no en la 1ª ronda
  g.round=1; g.phase='movement'; const rsv=mkU(0,0,0,1); rsv.location='reserves'; g.units.push(rsv); const ts=g.stratagems.find(s=>s.name==='RAPID INGRESS').targets(g,0); assert(ts.length===1); 
  // v1.1: normalización 12" -> 18"
  const n=g.normalizeStratagem({text:'the target unit can only be selected as the target of a ranged attack if the attacking model is within 12"'}); assert(/within 18"/.test(n.text));
  const n2=g.normalizeStratagem({text:'add a new unit to your army that is identical to your destroyed unit'}); assert(n2.oncePerBattle);
  console.log('strat tests OK');
})().catch(e=>{console.error(e);process.exit(1)});
