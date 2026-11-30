const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
const b=R.makeUnit(db,'BULLGRYN SQUAD',{owner:0}),e=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});
const g=new Game({units:[b,e],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});UA.install(g);
assert.ok(b.models.every(m=>m.prof.W===4&&m.wounds===4),'Slabshield W4 '+b.models.map(m=>m.prof.W+'/'+m.wounds));
assert.ok(b.models.every(m=>m.prof.InSv==null||m.prof.InSv<=4));
console.log('lote176 ok');
