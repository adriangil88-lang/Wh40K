const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),E=require('../effects'),UA=require('../unitabil');const db=R.loadDB();
const arco=R.makeUnit(db,'ARCO-FLAGELLANTS',{owner:0}),mort=R.makeUnit(db,'MORTIFIERS',{owner:0}),en=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});
const g=new Game({units:[arco,mort,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();UA.install(g);
assert.strictEqual(mort.flags.lingerOnDeath,2);assert.ok(mort.flags.lingerMeleeOnly);
await0();async function await0(){await g.trigger('unitSelectedToFight',arco);
const w=arco.models[0].weapons.find(x=>/arco-flail/i.test(x.name));assert.ok(w,'arco-flail');
assert.strictEqual(E.attacksSet(g,arco,w,arco.models[0]),6);console.log('lote157 ok');}
