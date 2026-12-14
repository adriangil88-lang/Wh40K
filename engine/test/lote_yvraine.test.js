// v1.7 Herald of Ynnead: además de herir, repite impactos de 1
const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
const y=R.makeUnit(db,'YVRAINE',{owner:0}),e=R.makeUnit(db,'TRAITOR ENFORCER',{owner:1});
assert(/Re.roll hit rolls of 1/i.test(y.sheet.rules.abilities.find(a=>a.name==='Herald of Ynnead').text));
const g=new Game({units:[y,e],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3});g.notify=async()=>{};UA.install(g);
y.models.forEach(m=>{m.x=20;m.y=20;});e.models.forEach((m,i)=>{m.x=21.5+i*0.1;m.y=20;});
(async()=>{await g.trigger('startOfBattle');g.phase='fight';await g.trigger('startOfFight');
const ops=(g.activeEffects||[]).filter(f=>f.stratagem==='Herald of Ynnead').flatMap(f=>f.ops);
assert(ops.some(o=>o.what==='hit')&&ops.some(o=>o.what==='wound'),'repite hit y wound 1');console.log('lote_yvraine ok');})().catch(x=>{console.error(x);process.exit(1)});
