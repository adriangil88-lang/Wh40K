const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
const mk=u=>{const g=new Game({units:[u],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};UA.install(g);return g;};
(async()=>{
{const u=R.makeUnit(db,'REAPER',{owner:0});const g=mk(u);assert(g.activeEffects.some(e=>e.stratagem==='Eradicate The Foe'&&e.ops.length>0));}
for(const [n,a,either] of [['KNIGHT DESPOILER','Seething Hatred',true],['HERETIC ASTARTES DAEMON PRINCE','Ascended Daemon',false]]){
const u=R.makeUnit(db,n,{owner:0});const g=mk(u);assert(JSON.stringify(g.unitAbilReport.installed).includes(a));
await g.trigger('unitSelectedToShoot',u,0);assert(u.flags.freeRr&&u.flags.freeRr.hit===1&&u.flags.freeRr.wound===1,a);assert(!!u.flags.freeRr.either===either,'either '+a);
await g.trigger('afterShooting',u);assert(!u.flags.freeRr);
await g.trigger('unitSelectedToFight',u,0);assert(u.flags.freeRr,'fight '+a);await g.trigger('afterFight',u);assert(!u.flags.freeRr);}
console.log('lote361 ok');})().catch(e=>{console.error(e);process.exit(1)});
