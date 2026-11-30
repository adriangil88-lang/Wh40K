const assert=require('assert'); const {Game}=require('../index'); const M=require('../missions'); const L=require('../layouts'); const U=require('../unit');
(async()=>{
  const sc={areas:[],board:{w:60,h:44},objectives:L.objectivesOf('p09_A').map(o=>Object.assign({controller:null},o))};
  const mk=(owner,x,y,kw=[],shocked=false)=>U.mkUnit({owner,keywords:kw,battleShocked:shocked,models:[U.mkModel({x,y,r:.8,prof:{W:1}})]});
  const run=async(units,txt,p=0)=>{const g=new Game({units,scenario:sc,seed:1,stratagems:[],notify:async()=>{},ask:async(k,q,pl,d)=>d&&d()});L.attach(g,'p09_A',0);return M.evalItem(g,p,txt,new Set());};
  const A="One unit from your army (excluding AIRCRAFT and Battle-shocked units) is wholly within your opponent's deployment zone.";
  const B="Two or more units from your army (excluding AIRCRAFT and Battle-shocked units) are wholly within your opponent's deployment zone.";
  // zona defensor en motor: x 40..60,y 22..44  y  x 48..60 (página y 48..60 -> motor x 48..60, y 0..22)
  assert.strictEqual(await run([mk(0,50,30)],A),1);
  assert.strictEqual(await run([mk(0,50,30,['AIRCRAFT'])],A),0);
  assert.strictEqual(await run([mk(0,50,30,[],true)],A),0);
  assert.strictEqual(await run([mk(0,40.5,30)],A),0,'peana fuera por 0.1: no está wholly');
  assert.strictEqual(await run([mk(0,50,30),mk(0,55,35)],B),1);
  assert.strictEqual(await run([mk(0,50,30)],B),0);
  assert.strictEqual(await run([mk(1,5,10)],'No enemy units are within your deployment zone.'),0);
  assert.strictEqual(await run([mk(1,30,22)],'No enemy units are within your deployment zone.'),1);
  assert.strictEqual(await run([mk(1,5,10)],'No enemy units are wholly within your territory.'),0);
  assert.strictEqual(await run([mk(1,50,40)],'No enemy units are wholly within your territory.'),1);
  const E1='One or more friendly units (excluding AIRCRAFT and battle-shocked units) are within 6" of one or more battlefield edges and not within your territory.';
  assert.strictEqual(await run([mk(0,55,40)],E1),1,'borde cerca y en territorio rival');
  assert.strictEqual(await run([mk(0,3,10)],E1),0,'borde pero en su propio territorio');
  assert.strictEqual(await run([mk(0,30,22)],E1),0,'centro: lejos de bordes');
  console.log('zones eval OK');
})().catch(e=>{console.error(e);process.exit(1)});
