const assert=require('assert'); const {Game}=require('../index'); const M=require('../missions'); const L=require('../layouts'); const U=require('../unit');
(async()=>{
  const objs=L.objectivesOf('p09_A'); assert(objs.every(o=>o.x<=60&&o.y<=44));
  const sc={areas:[],board:{w:60,h:44},objectives:objs.map(o=>Object.assign({controller:null},o))};
  const mkUnit=(owner,x,y,kw=[])=>U.makeUnit?U.makeUnit({owner,keywords:kw,models:[{x,y,r:.8,alive:true,wounds:1}]}):null;
  const g=new Game({units:[],scenario:sc,seed:1,stratagems:[],notify:async()=>{},ask:async(k,p,pl,d)=>d&&d()});
  L.attach(g,'p09_A',0);
  // p09: zona defensor (página) = x 22..44,y 40..60 => motor x 40..60,y 22..44
  assert(g.inOwnZone({x:50,y:30,r:.8},1)&&!g.inOwnZone({x:50,y:30,r:.8},0)&&g.inOwnZone({x:5,y:10,r:.8},0));
  assert(g.inTerritory({x:5,y:10},0)&&g.inEnemyTerritory({x:5,y:10},1)&&!g.inTerritory({x:50,y:40},0));
  console.log('layout+engine coords OK');
})();
