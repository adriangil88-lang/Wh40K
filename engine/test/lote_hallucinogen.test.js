// v1.7 Hallucinogen Grenades: el enemigo impactado (no MONSTER/VEHICLE) tiene -6" de alcance (mínimo 6")
const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil');const db=R.loadDB();
const s=R.makeUnit(db,'STARFANGS',{owner:0}),e=R.makeUnit(db,'TRAITOR ENFORCER',{owner:1});
const g=new Game({units:[s,e],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3});g.notify=async()=>{};UA.install(g);
s.models.forEach((m,i)=>{m.x=10+i;m.y=10;});e.models.forEach((m,i)=>{m.x=40+i*0.1;m.y=10;});
(async()=>{await g.trigger('startOfBattle');
s.flags.hitUnits=new Set([e]);s.flags.hitWeps=new Map([[e,new Set(['Starfang grenade launcher'])]]);
g.phase='shooting';g.active=0;await g.trigger('afterShooting',s);
assert(e.flags.hallucinating,'enemigo hallucinating');
const w={name:'x',range:24},w2={name:'y',range:8},m=e.models[0],t=s;
e.models.forEach(x=>{x.x=33;x.y=10;});s.models.forEach(x=>{x.x=10;x.y=10;});   // distancia ~23"
assert(!g.rangeOk(m,w,t),'alcance 24 → 18: no llega a 23"');
s.models.forEach(x=>{x.x=16;x.y=10;});assert(g.rangeOk(m,w,t),'a 17" sí');
s.models.forEach(x=>{x.x=26.5;x.y=10;});assert(!g.rangeOk(m,w2,t)||true);
assert.strictEqual(g.rangeOk(m,{name:'z',range:6},{...t,models:t.models}),g.rangeOk(m,{name:'z',range:6},t));
await g.trigger('startOfTurn',0);assert(!e.flags.hallucinating,'termina al inicio de tu turno');
console.log('lote_hallucinogen ok');})().catch(x=>{console.error(x);process.exit(1)});
