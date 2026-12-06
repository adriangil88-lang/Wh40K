const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{
const tw=R.makeUnit(db,'TYRANID WARRIORS WITH MELEE BIO-WEAPONS',{owner:0});tw.location='battlefield';tw.models.forEach((m,j)=>{m.x=10+j;m.y=10;m.onBattlefield=true});
const g=new Game({units:[tw],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>q==='chooseAbilityOption'?o.options[2]:d();UA.install(g);
g.active=0;g.phase='fight';g.turn=1;const T0=tw.models[0].prof.T;await g.trigger('unitSelectedToFight',tw);
console.log('T',T0,tw.models[0].prof.T);assert.strictEqual(tw.models[0].prof.T,T0+1);
await g.trigger('unitSelectedToFight',tw);assert.strictEqual(tw.models[0].prof.T,T0+1,'una selección por fase');
console.log('lote452 ok');})().catch(x=>{console.error(x);process.exit(1)});
