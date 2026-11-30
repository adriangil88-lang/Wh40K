const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{
const u=R.makeUnit(db,'SUCCUBUS',{owner:0}),e=R.makeUnit(db,'TRAITOR ENFORCER',{owner:1});
const g=new Game({units:[u,e],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};UA.install(g);
assert(g.activeEffects.some(x=>x.stratagem==='Bloody Spectacle'&&x.ops.length===2),'efecto rr');
const cp0=g.players[0].cp;g.curAttacker=u;const ch=e.models.find(m=>m.label==='TRAITOR ENFORCER'),og=e.models.find(m=>m.label==='TRAITOR OGRYN');
ch.keywords=['CHARACTER'];await g.trigger('modelDestroyed',og);assert.strictEqual(g.players[0].cp,cp0,'Ogryn (no CHARACTER) no da CP');
await g.trigger('modelDestroyed',ch);assert.strictEqual(g.players[0].cp,cp0+1,'+1CP por modelo CHARACTER');
console.log('lote365 ok');})().catch(e=>{console.error(e);process.exit(1)});
