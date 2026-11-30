const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
(async()=>{const c=R.makeUnit(db,'SAINT CELESTINE',{owner:0,count:3});
const g=new Game({units:[c],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();
c.location='battlefield';c.models.forEach((m,i)=>{m.x=10+i*2;m.y=10;m.onBattlefield=true;});UA.install(g);
const gem=c.models.find(m=>/geminae/i.test(m.label));assert.ok(gem,'Geminae en la unidad: '+c.models.map(m=>m.label));
gem.destroyed=true;gem.wounds=0;gem.onBattlefield=false;
await g.trigger('startOfCommand',0);
assert.strictEqual(gem.destroyed,false);assert.strictEqual(gem.wounds,gem.prof.W);
console.log('lote161 ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
