const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),E=require('../effects');const db=R.loadDB();
(async()=>{const sc=R.makeUnit(db,'SHIELD-CAPTAIN',{owner:0}),en=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});
const g=new Game({units:[sc,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:6,stratagems:[],detachments:['Heralds of the Throne','x']});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>(k==='useOncePerBattle'?true:d());
let applied=[];g.applyKatahStance=async(u,c)=>{applied.push(c);const eff={ops:[],target:u,player:u.owner,stratagem:c,undo:[],duration:'phase',turn:g.turn};(g.activeEffects||=[]).push(eff);};UA.install(g);
[sc,en].forEach((u,j)=>{u.location='battlefield';u.models.forEach((m,i)=>{m.onBattlefield=true;m.x=10+i+j*1.5;m.y=10;});});g.phase='fight';
await g.trigger('unitSelectedToFight',sc,0);assert.deepStrictEqual(applied,['Dacatarai','Kaptaris']);
await g.trigger('afterFight',sc);assert.ok(!(g.activeEffects||[]).some(e=>e.stratagem==='Dacatarai'),'se retiran tras luchar');
await g.trigger('unitSelectedToFight',sc,0);assert.strictEqual(applied.length,2,'una vez por batalla');
console.log('lote204 ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
