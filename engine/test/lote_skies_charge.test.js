// FAQ v1.7 / 21.03: un FLYING que se lanza a los cielos al cargar lo declara ANTES de tirar y resta 2" a la distancia máxima (tirada 9 → 7").
const assert=require('assert');const R=require('../roster'),{Game}=require('../index');const db=R.loadDB();
(async()=>{
const u=R.makeUnit(db,'HARPY',{owner:0}),e=R.makeUnit(db,'TRAITOR ENFORCER',{owner:1});
assert(u.models.some(m=>require('../unit').modelKw(m).includes('FLY')),'Harpy vuela');
const g=new Game({units:[u,e],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};
const order=[];let seen=null;
g.ask=async(k,p,d,def)=>{order.push(k);if(k==='takeToSkies')return true;if(k==='selectChargeTargets'){seen=d.max;return [];}return def&&def();};
const dd=g.dice.d6.bind(g.dice);let n=0;g.dice.d6=()=>{order.push('d6');return [4,5][n++%2];};
await g.resolveCharge(u,0,{targetRange:100}).catch(()=>{});
assert(order.indexOf('takeToSkies')>=0&&order.indexOf('takeToSkies')<order.indexOf('d6'),'declara antes de tirar: '+order.join());
assert.strictEqual(seen,7,'máx 9−2');
console.log('lote_skies_charge ok');})().catch(e=>{console.error(e);process.exit(1)});
