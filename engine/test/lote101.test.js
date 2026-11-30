const assert=require('assert');const fs=require('fs');
const s=fs.readFileSync(__dirname+'/../unitabil.js','utf8');assert(/noFallBackFn/.test(s));
const U=require('../unit');const u={battleShocked:false,flags:{ocFn:()=>0}};assert.strictEqual(U.ocOf({unit:u,prof:{OC:2}}),0);
u.flags.ocFn=()=>null;assert.strictEqual(U.ocOf({unit:u,prof:{OC:2}}),2);console.log('lote101 ok');
{const U=require('../unit');const u={battleShocked:false,flags:{ocBonusFn:m=>m.name==='Hunting Wolf'?1:0}};assert.strictEqual(U.ocOf({unit:u,name:'Hunting Wolf',prof:{OC:1}}),2);assert.strictEqual(U.ocOf({unit:u,name:'X',prof:{OC:1}}),1);console.log('hounds ok');}
assert(/Backroom Deals/.test(fs.readFileSync(__dirname+'/../phase_misc.js','utf8')));console.log('backroom ok');
