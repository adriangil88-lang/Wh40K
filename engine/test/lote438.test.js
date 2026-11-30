const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{
const dj=R.makeUnit(db,'DEATH JESTER',{owner:0}),rs=R.makeUnit(db,'RETRIBUTOR SQUAD',{owner:0});
[dj,rs].forEach((u,i)=>{u.location='battlefield';u.models.forEach((m,j)=>{m.x=10+j;m.y=10+i*5;m.onBattlefield=true})});
const g=new Game({units:[dj,rs],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>d();UA.install(g);
g.active=0;g.phase='shooting';g.turn=1;
await g.trigger('unitSelectedToShoot',dj,0);
assert((g.activeEffects||[]).some(e=>e.stratagem==='Cruel Amusement'),'Cruel Amusement');
let gained=0;g.players[0].gainMiracle=async()=>{gained++};
for(let i=0;i<3;i++)await g.trigger('actOfFaithPerformed',rs,'hit',0);
assert.strictEqual(gained,2,'Cherubs 2 veces');
console.log('lote438 ok');})().catch(x=>{console.error(x);process.exit(1)});
