const assert=require('assert');const R=require('../roster'),{Game}=require('../index'),UA=require('../unitabil'),U=require('../unit');const db=R.loadDB();
(async()=>{
const a=R.makeUnit(db,'ARKANYST EVALUATOR',{owner:0}),h=R.makeUnit(db,'HEARTHKYN WARRIORS',{owner:0}),n=R.makeUnit(db,'NEXOS',{owner:0});
[a,h,n].forEach((u,i)=>{u.location='battlefield';u.models.forEach((m,j)=>{m.x=10+j*1.2;m.y=5+i*(u===n?20:1.5);m.onBattlefield=true})});
const g=new Game({units:[a,h,n],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:3,stratagems:[]});g.notify=async()=>{};g.ask=async(q,p,o,d)=>d();UA.install(g);await g.trigger('startOfBattle');
if(U.unitKeywords(h).has('INFANTRY')&&U.unitKeywords(h).has('LEAGUES OF VOTANN'))assert(a.keywords.includes('LONE OPERATIVE'),'Lone Operative cerca de unidad Votann');
h.models.forEach(m=>{m.y=30});await g.trigger('unitMoved',h);assert(!a.keywords.includes('LONE OPERATIVE'),'se pierde al alejarse');
g.players[0].ambushMarkers=[{x:30,y:20}];g.ask=async(q,p,o,d)=>q==='placeAmbushMarker'?{x:40,y:20}:d();g.turn=3;await g.trigger('startOfCommand',0);
assert(Math.abs(g.players[0].ambushMarkers[0].x-36)<1e-6,'marcador movido 6" hacia el punto');
console.log('lote416 ok');})().catch(e=>{console.error(e);process.exit(1)});
