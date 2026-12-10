// 20.01: los puntos en reservas antes de la batalla no pueden pasar del 50 % del límite
const assert=require('assert');const R=require('../roster'),{Game}=require('../index');const db=R.loadDB();
(async()=>{const a=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:0}),b=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:0}),e=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});
a.points=300;b.points=300;e.points=100;
const g=new Game({units:[a,b,e],scenario:{areas:[],objectives:[],board:{w:60,h:44},deployment:[]},seed:1,stratagems:[]});g.battleSize='INCURSION';g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d?d():undefined;
[a,b,e].forEach(u=>{u.location='setup';});
const decl={reserves:[a.id,b.id],embark:[],attach:[]};await g.declareFormations(decl);
assert.strictEqual(a.location,'reserves','la primera cabe (300 ≤ 500)');
assert.notStrictEqual(b.location,'reserves','la segunda superaría 500');
console.log('lote_reserves50 ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
