const assert=require('assert'),T=require('../terrain'),U=require('../unit');
const P={M:6,T:4,Sv:3,InSv:null,W:1,Ld:6,OC:2};
const M=(x,y,o={})=>U.mkModel({prof:{...P},x,y,keywords:['INFANTRY'],h:1.2,...o});
const sc={areas:[{id:'A',poly:[[10,-3],[14,-3],[14,3],[10,3]],features:[{id:'f1',category:'dense',poly:[[11,-3],[13,-3],[13,3],[11,3]],height:6}]}],objectives:[]};
const a=M(0,0),b=M(24,0),c=M(12,10);
const ua=U.mkUnit({owner:0,models:[a]}),ub=U.mkUnit({owner:1,models:[b]}),uc=U.mkUnit({owner:1,models:[c]});
const env={scenario:sc,allModels:[a,b,c],turnInfo:{turn:2,prevTurn:1}};
assert(!T.visible(a,b,env),'dense bloquea'); assert(T.visible(a,c,env),'rodeando es visible');
// cover: infantería dentro de área
const d=M(12,0.0); const ud=U.mkUnit({owner:1,models:[d]}); env.allModels.push(d);
assert(T.hasCover(a,ud,{...env}),'infantería en área = cover');
// objetivo por marcador: OC suma
const o={id:1,x:5,y:5}; const m1=M(5,5),m2=M(6,5); const u1=U.mkUnit({owner:0,models:[m1,m2]}); const lv=T.controlLevels(o,[u1],sc).lv; assert.deepStrictEqual(lv,[4,0]);
T.updateControl(o,[u1],sc); assert.strictEqual(o.controller,0);
u1.battleShocked=true; T.updateControl(o,[u1],sc); assert.strictEqual(o.controller,null);
// asegurado se mantiene
o.secured=0; T.updateControl(o,[u1],sc); assert.strictEqual(o.controller,0);
console.log('terrain tests OK');
