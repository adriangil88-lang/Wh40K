// v1.7 Grinding Line-breaker (Goliath Rockgrinder): Crushing Impact −1 CP, una vez por fase y unidad
const assert=require('assert');const R=require('../roster'),{Game,strat}=require('../index');const db=R.loadDB();
(async()=>{
const a=R.makeUnit(db,'GOLIATH ROCKGRINDER',{owner:0}),e=R.makeUnit(db,'TRAITOR ENFORCER',{owner:1});
assert(/Crushing Impact stratagem/.test(a.sheet.rules.abilities.find(x=>x.name==='Grinding Line-breaker').text));
const g=new Game({units:[a,e],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3});g.notify=async()=>{};g.ask=async(k,p,d,def)=>def?def():null;
const def=Object.assign({},strat.core.find(s=>s.name==='CRUSHING IMPACT'));assert(def.name);def.apply=async()=>true;def.cp=2;
g.players[0].cp=10;g.phase='charge';await strat.use(g,0,def,a,null,{});const d1=10-g.players[0].cp;
await strat.use(g,0,def,a,null,{});const d2=10-g.players[0].cp-d1;
assert.strictEqual(d1,1,'1ª vez −1 PC');assert.strictEqual(d2,2,'2ª vez en la fase: coste completo');
console.log('lote_line_breaker ok');})().catch(e=>{console.error(e);process.exit(1)});
