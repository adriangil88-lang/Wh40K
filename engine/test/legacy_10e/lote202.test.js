const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),E=require('../effects');const db=R.loadDB();
(async()=>{
const w=u=>u.models.map(m=>(m.weapons||[]).map(x=>x.name).join(','));const s=w(R.makeUnit(db,'SANCTIFIERS',{owner:0}));
assert.ok(/Holy fire/.test(s[0])&&/Death Cult blades/.test(s[2])&&/Plasma gun/.test(s[3])&&/Ministorum flamer/.test(s[4])&&/hand flamer/.test(s[5]));
const tr=R.makeUnit(db,'TRAJANN VALORIS',{owner:0}),en=R.makeUnit(db,'LAND RAIDER',{owner:1}),tp=R.makeUnit(db,'TECH-PRIEST DOMINUS',{owner:0});
const g=new Game({units:[tr,en,tp],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:2,stratagems:[]});g.notify=async()=>{};
g.ask=async(k,p,pl,d)=>k==='pickMomentShackle'?'axe':k==='selectEnemyUnit'?en:d();UA.install(g);
[tr,en,tp].forEach((u,j)=>{u.location='battlefield';u.models.forEach((m,i)=>{m.onBattlefield=true;m.x=10+i+(j===1?1.5:0)+(j===2?-1.5:0);m.y=10;});});
g.phase='fight';await g.trigger('startOfFight',0);
const m=tr.models[0],ax=m.weapons.find(x=>/watcher/i.test(x.name));assert.strictEqual(E.attacksSet(g,tr,ax,m),12,'Watcher’s Axe A12');
const hp0=en.models[0].wounds;g.dice.d6=()=>5;const old=g.dice.expr.bind(g.dice);g.dice.expr=e=>e==='D6'?3:old(e);
await g.trigger('startOfFight',0);console.log('vehicle wounds',hp0,'->',en.models[0].wounds,'engaged',g.engagedWith(tp).length);
console.log('lote202 ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
