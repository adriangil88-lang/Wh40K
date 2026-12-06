const assert=require('assert');const R=require('../roster'),{Game}=require('../index');const db=R.loadDB();
const sup=db.find(u=>u.role==='SUPPORT'),a=R.makeUnit(db,sup.name,{owner:0}),b=R.makeUnit(db,sup.leads[0],{owner:0}),e=R.makeUnit(db,'INTERCESSOR SQUAD',{owner:1});
[a,b,e].forEach(u=>u.location='setup');
const g=new Game({units:[a,b,e],scenario:{areas:[],objectives:[],board:{w:60,h:44}},seed:1,stratagems:[]});g.notify=async()=>{};
(async()=>{const d={attach:[],reserves:[],embark:[]};await g.chooseAttachments(d,[0,1]);
assert.deepStrictEqual(d.attach,[[a.id,b.id,'support']],'el apoyo se adjunta a su guardia');
g.attachUnits(b,a,'support');assert(b.components.some(c=>c.role==='support'));console.log('attach11 OK');})().catch(x=>{console.error(x.stack);process.exit(1)});
