// 01.07: las unidades que NO están en el campo (reservas/embarcadas) deben tirar battle-shock en Mando si están en battle-shock o a media fuerza
const assert=require('assert');const R=require('../roster'),{Game}=require('../index');const db=R.loadDB();
(async()=>{const u=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:0}),e=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});
const g=new Game({units:[u,e],scenario:{areas:[],objectives:[],board:{w:60,h:44},deployment:[]},seed:3,stratagems:[]});
g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d?d():undefined;
u.location='reserves';u.models.forEach(m=>m.onBattlefield=false);u.battleShocked=true;
let n=0;g.on('battleShockFailed',async()=>n++);g.on('battleShockPassed',async()=>n++);
g.round=2;g.turn=1;g.active=0;await g.phase_command(0);
assert.strictEqual(n,1,'la unidad en reservas y en battle-shock debe tirar');
console.log('lote_bs_offfield ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
