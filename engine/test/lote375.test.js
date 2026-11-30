const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),EF=require('../effects');const db=R.loadDB();
(async()=>{
const r=R.makeUnit(db,'RAPIER CARRIER',{owner:0}),b=R.makeUnit(db,'BLADEGUARD ANCIENT',{owner:0});
const g=new Game({units:[r,b],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,o,d)=>d();UA.install(g);await g.trigger('startOfBattle');
await g.trigger('unitRemainedStationary',r,0);
assert((g.activeEffects||[]).some(e=>e.target===r&&e.ops.some(o=>o.k==='atk.abil'&&o.abil==='LETHAL HITS'&&o.cond)),'Powerful Volley');
const m=b.models[0],w=m.weapons.find(x=>!/bolt|pistol|grenade/i.test(x.name))||m.weapons[0];const n0=EF.attacksBonus(g,b,w,m);
await g.trigger('unitSelectedToFight',b,0);
assert((g.activeEffects||[]).some(e=>e.target===b&&e.stratagem==='Deeds Of Heroism'),'Deeds Of Heroism');
await g.trigger('unitSelectedToFight',b,0);assert.strictEqual((g.activeEffects||[]).filter(e=>e.stratagem==='Deeds Of Heroism').length,1,'una vez por batalla');
console.log('lote375 ok');})().catch(e=>{console.error(e);process.exit(1)});
