const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),A=require('../attack');const db=R.loadDB();
(async()=>{
const u=R.makeUnit(db,'UTHAR THE DESTINED',{owner:0});u.location='battlefield';u.models.forEach(m=>{m.x=5;m.y=5;m.onBattlefield=true});
const g=new Game({units:[u],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>d();UA.install(g);
g.players[0].res={YP:0};g.turn=1;const ctx={game:g,ask:(q,p,o,d)=>g.ask(q,p,o,d)};const sc=A.sixChanger||null;
if(!sc){console.log('sixChanger no exportado');process.exit(0)}
const c=[{model:u.models[0],roll:2,i:0}];
assert.strictEqual(await sc(ctx,'hit',0,c),null,'sin YP no se usa');
g.players[0].res.YP=2;assert.strictEqual(await sc(ctx,'hit',0,c),0,'con YP se usa');assert.strictEqual(g.players[0].res.YP,1,'gasta 1 YP');
assert.strictEqual(await sc(ctx,'hit',0,c),null,'una vez por turno');g.turn=2;assert.strictEqual(await sc(ctx,'wound',0,c),0,'otro turno');
console.log('lote421 ok');})().catch(x=>{console.error(x);process.exit(1)});
