// 13.11.01: oculto + no totalmente visible por terreno denso ⇒ detection range −3" (15 → 12)
const assert=require('assert'),T=require('../terrain'),U=require('../unit');
const mkm=(x,y,kw)=>U.mkModel({prof:{M:6,T:4,Sv:3,W:1,Ld:6,OC:1},x,y,r:.6,keywords:kw||['INFANTRY']});
const sc={areas:[{id:'D',poly:[[30,0],[40,0],[40,10],[30,10]],features:[{id:'d1',category:'dense',poly:[[31,4.7],[32,4.7],[32,5.3],[31,5.3]],height:6}]}],objectives:[],board:{w:60,h:44}};
const mk=(x)=>{const a=mkm(x,5),b=mkm(35,5);U.mkUnit({owner:0,name:'A',keywords:['INFANTRY'],models:[a]});U.mkUnit({owner:1,name:'B',keywords:['INFANTRY'],models:[b]});return[a,b];};
const env={scenario:sc,turnInfo:{turn:3,prevTurn:2},allModels:[]};
{const [a,b]=mk(21.5); const d=Math.hypot(a.x-b.x,a.y-b.y)-a.r-b.r; // ≈ 12.7: entre 12 y 15
 assert.ok(d>12&&d<15,'d='+d); assert.ok(T.isHidden(b,sc,env.turnInfo),'oculto'); env.allModels=[a,b];
 assert.strictEqual(T.visible(a,b,env),false,'gone to ground: detección 12" < '+d.toFixed(2)); }
{const [a,b]=mk(25); env.allModels=[a,b]; assert.strictEqual(T.visible(a,b,env),true,'dentro de 12" sí se ve'); }
console.log('lote_gone_to_ground ok');
