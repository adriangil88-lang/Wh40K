const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{
{const l=R.makeUnit(db,'DIALOGUS',{owner:0}),b=R.makeUnit(db,'BATTLE SISTERS SQUAD',{owner:0});const g=new Game({units:[l,b],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};UA.install(g);
 assert(!b.flags.stirringRhetoric);g.attachUnits(b,l);await g.trigger('startOfBattle');assert(b.flags.stirringRhetoric,'flag en anfitrión');}
{const l=R.makeUnit(db,'AESTRED THURGA AND AGATHAE DOLAN',{owner:0}),b=R.makeUnit(db,'BATTLE SISTERS SQUAD',{owner:0}),e=R.makeUnit(db,'TRAITOR ENFORCER',{owner:1});
 const g=new Game({units:[l,b,e],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};UA.install(g);let gained=0;g.players[0].gainMiracle=async()=>{gained++;};
 g.attachUnits(b,l);g.curAttacker=b;await g.trigger('unitDestroyed',e);assert.strictEqual(gained,1,'+1 dado por unidad destruida');
 const ag=l.models.find(m=>m.label==='AGATHAE DOLAN');ag.destroyed=true;ag.wounds=0;gained=0;await g.trigger('modelDestroyed',ag);assert(gained>=1&&gained<=3,'D3 al morir Agathae: '+gained);
 gained=0;await g.trigger('unitDestroyed',e);assert.strictEqual(gained,0,'sin Agathae no gana más');}
console.log('lote369 ok');})().catch(e=>{console.error(e);process.exit(1)});
