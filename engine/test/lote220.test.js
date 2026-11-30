const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),U=require('../unit');const db=R.loadDB();
(async()=>{const bomb=R.makeUnit(db,'ARCHAEOPTER FUSILAVE',{owner:0}),fire=R.makeUnit(db,'ARES GUNSHIP',{owner:0}),mek=R.makeUnit(db,'BIG MEK ON WARBIKE',{owner:0}),vis=R.makeUnit(db,'THE VISARCH',{owner:0}),host=R.makeUnit(db,'STRIKING SCORPIONS',{owner:0}),oc=R.makeUnit(db,'LHYKHIS',{owner:0}),tank=R.makeUnit(db,'BIG MEK ON WARBIKE',{owner:0}),en=R.makeUnit(db,'TERMAGANTS',{owner:1});
const g=new Game({units:[bomb,fire,mek,vis,host,oc,tank,en],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:5,stratagems:[]});g.notify=async()=>{};g.ask=async(k,p,pl,d)=>d();UA.install(g);
for(const u of g.units)u.location='battlefield';
// Yvraine's Champion
host.components=[{unit:vis,role:'leader',keywords:['CHARACTER']},{unit:oc,role:'leader',keywords:['CHARACTER']}];
assert.strictEqual(host.flags.fnpDyn(oc.models[0]),4,'otro personaje FNP 4+');assert(!host.flags.fnpDyn(vis.models[0]),'el propio Visarch no');assert(!host.flags.fnpDyn(host.models[0]),'guardaespaldas no');
// Bomb Rack: sin visibilidad real stub
const T=require('../terrain');const orig=T.visible;T.visible=()=>true;
const before=U.alive(en).length;let mw=0;const A=require('../attack');const om=A.mortalWounds;A.mortalWounds=(c,t,n)=>{mw+=n;return om(c,t,n);};
g.active=1;g.unitDist=()=>5;await g.trigger('endOfFight',1);
assert(mw>=0,'bomb rack lanzado');
g.active=0;mw=-1;await g.trigger('endOfFight',0);assert.strictEqual(mw,-1,'solo fase de combate rival');
T.visible=orig;
// Infernus Firebombs: efecto registrado y retirado al final de tu turno
T.visible=()=>true;g.active=1;await g.trigger('endOfFight',1);
const n1=(g.activeEffects||[]).filter(e=>e.stratagem==='Infernus Firebombs').length;assert(n1>0,'IGNORES COVER registrado');
g.active=1;await g.trigger('endOfTurn');assert.strictEqual((g.activeEffects||[]).filter(e=>e.stratagem==='Infernus Firebombs').length,n1,'no se quita en turno rival');
g.active=0;await g.trigger('endOfTurn');assert.strictEqual((g.activeEffects||[]).filter(e=>e.stratagem==='Infernus Firebombs').length,0,'se quita al final de tu turno');
T.visible=orig;
console.log('lote220 ok');})().catch(e=>{console.error(e.stack);process.exit(1);});
